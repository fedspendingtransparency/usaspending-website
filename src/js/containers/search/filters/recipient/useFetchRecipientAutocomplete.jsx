/**
 * useFetchRecipientAutocomplete.jsx
 * Created by Nick Torres 12/29/2026
 */

import { useEffect, useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchRecipientsAutocomplete } from 'helpers/searchHelper';

export const MIN_SEARCH_LENGTH = 3;
export const MAX_RECIPIENTS = 500;

const ONE_MINUTE = 60 * 1000;

// results can carry the name as `name` or as `recipient_name`
const getName = (recipient) => (recipient.name || recipient.recipient_name || '').toUpperCase();

// returns a sorted copy: the query's cached results must not be mutated
const sortByName = (recipients) => recipients.toSorted((a, b) => {
    const nameA = getName(a);
    const nameB = getName(b);
    if (nameA < nameB) return -1;
    if (nameA > nameB) return 1;
    return 0;
});

// cancels the request when the query is aborted, e.g. the search text changed before it finished
const searchRecipients = (searchText, signal) => {
    const request = fetchRecipientsAutocomplete({ search_text: searchText, limit: MAX_RECIPIENTS });
    signal?.addEventListener('abort', () => request.cancel(), { once: true });
    return request.promise.then((response) => response.data);
};

// searchText is expected to be debounced by the caller
const useFetchRecipientAutocomplete = (searchText) => {
    // spaces around the text do not count toward the minimum, and are not searched for
    const term = searchText.trim();
    const hasText = term.length > 0;
    const isLongEnoughToSearch = term.length >= MIN_SEARCH_LENGTH;

    const {
        data, isFetching, isError, error
    } = useQuery({
        queryKey: ['recipientAutocomplete', term],
        queryFn: ({ signal }) => searchRecipients(term, signal),
        enabled: isLongEnoughToSearch,
        retry: false,
        // keep the previous list while a new term loads, or while the text is too short to search
        placeholderData: keepPreviousData,
        // a term that was searched recently is not searched again
        staleTime: ONE_MINUTE
    });

    useEffect(() => {
        if (isError) console.error(`Recipient Request Error: ${error}`);
    }, [isError, error]);

    // Cleared text means no list. Text that is only too short keeps the previous list (placeholderData above).
    const response = hasText ? data : undefined;

    const recipients = useMemo(() => (response?.results ? sortByName(response.results) : []), [response]);

    return {
        recipients,
        maxRecipients: response?.count === MAX_RECIPIENTS,
        noResults: isLongEnoughToSearch && !isFetching && !isError && !response?.count,
        isLoading: isLongEnoughToSearch && isFetching,
        errorMessage: isError ? error.message : ''
    };
};

export default useFetchRecipientAutocomplete;
