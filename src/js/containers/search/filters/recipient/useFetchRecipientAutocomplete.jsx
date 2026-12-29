/**
 * useFetchRecipientAutocomplete.jsx
 * Created by Nick Torres 12/29/2026
 */

import { useEffect, useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchRecipientsAutocomplete } from 'helpers/searchHelper';

export const MIN_SEARCH_LENGTH = 3;
export const MAX_RECIPIENTS = 500;

const recipientName = (recipient) => (recipient.name ? recipient.name : recipient.recipient_name);

// searchText is expected to be debounced by the caller
const useFetchRecipientAutocomplete = (searchText) => {
    const enabled = searchText.length >= MIN_SEARCH_LENGTH;

    const {
        data, isFetching, isError, error
    } = useQuery({
        queryKey: ['recipientAutocomplete', searchText],
        queryFn: ({ signal }) => {
            const request = fetchRecipientsAutocomplete({ search_text: searchText, limit: MAX_RECIPIENTS });
            signal?.addEventListener('abort', () => request.cancel(), { once: true });
            return request.promise.then((res) => res.data);
        },
        enabled,
        retry: false,
        // keep the previous list on screen while a new term loads or while the text is too short to search,
        // and treat results as fresh so revisiting a term doesn't flash stale items while it refetches
        placeholderData: keepPreviousData,
        staleTime: 60 * 1000
    });

    useEffect(() => {
        if (isError) console.error(`Recipient Request Error: ${error}`);
    }, [isError, error]);

    // cleared text means no list; text that is just too short keeps the previous list
    const hasText = searchText.length > 0;

    // sorted copies: the query's cached results must not be mutated
    const recipients = useMemo(() => {
        if (!hasText || !data?.results) return [];
        return data.results.toSorted((a, b) => {
            const nameA = recipientName(a)?.toUpperCase();
            const nameB = recipientName(b)?.toUpperCase();
            if (nameA < nameB) return -1;
            if (nameA > nameB) return 1;
            return 0;
        });
    }, [data, hasText]);

    return {
        recipients,
        maxRecipients: hasText && data?.count === MAX_RECIPIENTS,
        noResults: hasText && enabled && !isFetching && !isError && !data?.count,
        isLoading: enabled && isFetching,
        errorMessage: isError ? error.message : ''
    };
};

export default useFetchRecipientAutocomplete;
