import { useState } from 'react';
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

let searchInstanceCount = 0;

// defined outside the hook so the counter mutation isn't made within render scope
const createQueryKey = () => ['nl-search-stream', ++searchInstanceCount];

const useRequestNLSearch = (prompt, method) => {
    // unique key per hook instance so a remounted page (e.g. arriving from the homepage hero)
    // never picks up the previous search's cached stream
    const [queryKey] = useState(createQueryKey);

    const requestHeader = {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ query: prompt?.trim() })
    };

    const { data, refetch, isFetching, isError, isSuccess } = useQuery({
        queryKey,
        enabled: false,
        retry: false,
        queryFn: streamedQuery({
            streamFn: async function* ({ signal }) {
                const getElapsedTime = startTimer();

                try {
                    const request = await fetch(LLM_API, { ...requestHeader, signal });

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

    const cancelQuery = () => {
        queryClient.cancelQueries({ queryKey })
            .then(() => queryClient.setQueryData(queryKey, []));
    };

    const clearNLCache = () => {
        queryClient.removeQueries({
            queryKey,
            exact: true
        });
    };

    return { parsedData: data, fetchNLSearch: refetch, cancelQuery, isFetching, fetchingError: isError, isSuccess, clearNLCache };
};

export default useRequestNLSearch;
