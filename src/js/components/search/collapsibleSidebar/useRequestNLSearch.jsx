import { useCallback, useEffect, useRef } from 'react';
import { useQuery, experimental_streamedQuery as streamedQuery, useQueryClient } from '@tanstack/react-query';
import GlobalConstants from 'GlobalConstants';
import Analytics from '../../../helpers/analytics/Analytics';
import { getSmartAssistKey } from '../../../helpers/smartAssistKey';
import { revokeSmartAssistAccess } from '../../../hooks/useSmartAssistAccess';
import { RESPONSE_TYPE } from './NLConstants';

// read per request: the key comes from the visitor's link, so it is not known when this module loads
const getHeaders = () => {
    const key = getSmartAssistKey();
    return key ? { 'Content-Type': 'application/json', 'X-LLM-API-Key': key } : { 'Content-Type': 'application/json' };
};

const LLM_API = GlobalConstants?.API + 'v2/llm/filter-search/';

// defined outside the hook so the impure performance.now() call isn't made within render scope
const startTimer = () => {
    const start = performance.now();
    return () => Math.round(performance.now() - start);
};

// Every consumer shares this key on purpose: the homepage/landing widget (NLSearchGovSpending) starts a
// request and is unmounted right away (the results view shows its loading state), while the sidebar's
// SidebarWrapper keeps observing the same stream and applies the result.
const QUERY_KEY = ['nl-search-stream'];

// cleanupOnUnmount: abort the in-flight stream and drop the cached result when the consumer unmounts.
// Only the long-lived consumer (the sidebar) should set it, so a returning visit never sees the previous
// search's stream; short-lived consumers must not, or they would cancel the request they started.
const useRequestNLSearch = (prompt, method, { cleanupOnUnmount = false } = {}) => {
    const queryClient = useQueryClient();

    // the stream reads the prompt from a ref so a caller can submit a query that
    // hasn't been rendered into `prompt` yet (e.g. the one passed from the homepage hero)
    const promptRef = useRef(prompt);
    useEffect(() => {
        promptRef.current = prompt;
    }, [prompt]);

    // when true the next request streams onto the existing results instead of replacing them
    // (e.g. a selected suggestion keeps the original search and progress on screen)
    const appendRef = useRef(false);

    const { data, refetch, isFetching, isError, isSuccess } = useQuery({
        queryKey: QUERY_KEY,
        enabled: false,
        retry: false,
        // the mode is read when the request runs, not when the hook renders
        queryFn: (context) => streamedQuery({
            refetchMode: appendRef.current ? 'append' : 'reset',
            streamFn: async function* ({ signal }) {
                const getElapsedTime = startTimer();

                try {
                    const request = await fetch(LLM_API, {
                        method: 'POST',
                        headers: getHeaders(),
                        body: JSON.stringify({ query: promptRef.current?.trim() }),
                        signal
                    });

                    if (request.status === 401) {
                        // the key was revoked or is wrong: drop it so Smart Assist goes away instead of failing again
                        revokeSmartAssistAccess(queryClient);
                        throw new Error('Smart Assist access was rejected');
                    }

                    const reader = request.body.getReader();
                    const decoder = new TextDecoder();
                    let buffer = '';

                    while (true) {
                        if (signal.aborted) {
                            break;
                        }
                        const { value, done } = await reader.read();
                        if (done) break;

                        buffer += decoder.decode(value, { stream: true });
                        const lines = buffer.split('\n');
                        buffer = lines.pop();

                        for (const line of lines) {
                            if (!line.trim()) continue;
                            const parsed = JSON.parse(line);
                            if (parsed.type === RESPONSE_TYPE.SEARCH_ERROR) {
                                yield parsed;
                                throw new Error(parsed.message ?? 'Search failed');
                            }
                            yield parsed;
                        }
                    }
                }
                finally {
                    Analytics.event({
                        category: 'Smart Assist – Performance',
                        action: 'Query Processing Time',
                        label: method,
                        value: `${getElapsedTime()}(milliseconds)`
                    });
                }
            },
            reducer: (acc, parsed) => [...acc, parsed],
            initialValue: []
        })(context)
    });

    // allow cancel api request
    const cancelQuery = useCallback(() => {
        queryClient.cancelQueries({ queryKey: QUERY_KEY })
            .then(() => queryClient.setQueryData(QUERY_KEY, []));
    }, [queryClient]);

    const clearNLCache = useCallback(() => {
        queryClient.removeQueries({ queryKey: QUERY_KEY, exact: true });
    }, [queryClient]);

    useEffect(() => {
        if (!cleanupOnUnmount) {
            return undefined;
        }
        return () => {
            queryClient.cancelQueries({ queryKey: QUERY_KEY, exact: true });
            queryClient.removeQueries({ queryKey: QUERY_KEY, exact: true });
        };
    }, [queryClient, cleanupOnUnmount]);

    // optionally accepts the prompt to send, otherwise uses the latest rendered `prompt`
    const fetchNLSearch = useCallback((overridePrompt, { append = false } = {}) => {
        if (typeof overridePrompt === 'string') {
            promptRef.current = overridePrompt;
        }
        appendRef.current = append;
        return refetch();
    }, [refetch]);

    return { parsedData: data, fetchNLSearch, cancelQuery, isFetching, fetchingError: isError, isSuccess, clearNLCache };
};

export default useRequestNLSearch;
