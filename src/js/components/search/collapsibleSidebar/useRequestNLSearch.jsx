import { useCallback, useEffect, useId, useRef } from 'react';
import { useQuery, experimental_streamedQuery as streamedQuery, useQueryClient } from '@tanstack/react-query';
import GlobalConstants from 'GlobalConstants';
import Analytics from '../../../helpers/analytics/Analytics';
import { RESPONSE_TYPE } from './NLConstants';

const headers = {
    'Content-Type': 'application/json',
    'X-LLM-API-Key': GlobalConstants?.LLM_HEADER_VALUE
};

const LLM_API = GlobalConstants?.API + 'v2/llm/filter-search/';

// defined outside the hook so the impure performance.now() call isn't made within render scope
const startTimer = () => {
    const start = performance.now();
    return () => Math.round(performance.now() - start);
};

const useRequestNLSearch = (prompt, method) => {
    // unique key per hook instance so a remounted page (e.g. arriving from the homepage hero)
    // never picks up the previous search's cached stream
    const id = useId();
    const queryKey = ['nl-search-stream', id];

    // the stream reads the prompt from a ref so a caller can submit a query that
    // hasn't been rendered into `prompt` yet (e.g. the one passed from the homepage hero)
    const promptRef = useRef(prompt);
    useEffect(() => {
        promptRef.current = prompt;
    }, [prompt]);

    const { data, refetch, isFetching, isError, isSuccess } = useQuery({
        queryKey,
        enabled: false,
        retry: false,
        queryFn: streamedQuery({
            streamFn: async function* ({ signal }) {
                const getElapsedTime = startTimer();

                try {
                    const request = await fetch(LLM_API, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({ query: promptRef.current?.trim() }),
                        signal
                    });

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
        })
    });

    // allow cancel api request
    const queryClient = useQueryClient();

    const cancelQuery = useCallback(() => {
        queryClient.cancelQueries({ queryKey: ['nl-search-stream', id] })
            .then(() => queryClient.setQueryData(['nl-search-stream', id], []));
    }, [queryClient, id]);

    const clearNLCache = useCallback(() => {
        queryClient.removeQueries({ queryKey: ['nl-search-stream', id], exact: true });
    }, [queryClient, id]);

    // abort any in-flight stream and drop this instance's cache entry on unmount
    useEffect(() => () => {
        queryClient.cancelQueries({ queryKey: ['nl-search-stream', id], exact: true });
        queryClient.removeQueries({ queryKey: ['nl-search-stream', id], exact: true });
    }, [queryClient, id]);

    // optionally accepts the prompt to send, otherwise uses the latest rendered `prompt`
    const fetchNLSearch = useCallback((overridePrompt) => {
        if (typeof overridePrompt === 'string') {
            promptRef.current = overridePrompt;
        }
        return refetch();
    }, [refetch]);

    return { parsedData: data, fetchNLSearch, cancelQuery, isFetching, fetchingError: isError, isSuccess, clearNLCache };
};

export default useRequestNLSearch;
