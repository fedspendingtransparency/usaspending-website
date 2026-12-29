/**
 * @jest-environment jsdom
 *
 * useFetchRecipientAutocomplete-test.jsx
 * Created by Nick Torres 12/29/2026
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import useFetchRecipientAutocomplete from 'containers/search/filters/recipient/useFetchRecipientAutocomplete';
import { fetchRecipientsAutocomplete } from 'helpers/searchHelper';

jest.mock('helpers/searchHelper', () => ({
    fetchRecipientsAutocomplete: jest.fn()
}));

const createWrapper = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    // eslint-disable-next-line react/display-name,react/prop-types
    return ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
};

const mockResponse = (data) => ({
    promise: Promise.resolve({ data }),
    cancel: jest.fn()
});

const recipientsData = {
    count: 3,
    results: [
        { id: 2, name: 'zeta corp', uei: 'ZZZ' },
        { id: 3, recipient_name: 'Alpha LLC' },
        { id: 1, name: 'Beta Inc', uei: 'BBB' }
    ]
};

const renderUseFetch = (initialText) => renderHook(
    ({ text }) => useFetchRecipientAutocomplete(text),
    { wrapper: createWrapper(), initialProps: { text: initialText } }
);

describe('useFetchRecipientAutocomplete', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('does not search until there are 3 characters', () => {
        const { result } = renderUseFetch('ab');

        expect(fetchRecipientsAutocomplete).not.toHaveBeenCalled();
        expect(result.current).toEqual({
            recipients: [],
            maxRecipients: false,
            noResults: false,
            isLoading: false,
            errorMessage: ''
        });
    });

    it('does not search text that is under 3 characters once the spaces around it are ignored', () => {
        ['   ', 'ab ', ' ab', '  a  '].forEach((text) => {
            const { result } = renderUseFetch(text);
            expect(result.current.isLoading).toBe(false);
        });

        expect(fetchRecipientsAutocomplete).not.toHaveBeenCalled();
    });

    it('searches for the text without the spaces around it', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result } = renderUseFetch('  acme ');

        await waitFor(() => expect(result.current.recipients).toHaveLength(3));
        expect(fetchRecipientsAutocomplete).toHaveBeenCalledWith({ search_text: 'acme', limit: 500 });
    });

    it('searches with the text and the 500 recipient limit', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result } = renderUseFetch('acme');

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(fetchRecipientsAutocomplete).toHaveBeenCalledWith({ search_text: 'acme', limit: 500 });
    });

    it('returns the recipients alphabetically by name, including those that only have a recipient_name', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result } = renderUseFetch('corp');

        await waitFor(() => expect(result.current.recipients).toHaveLength(3));
        expect(result.current.recipients.map((r) => r.id)).toEqual([3, 1, 2]);
    });

    it('does not reorder the response it was given', async () => {
        const response = { count: recipientsData.count, results: [...recipientsData.results] };
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(response));
        const { result } = renderUseFetch('corp');

        await waitFor(() => expect(result.current.recipients).toHaveLength(3));
        expect(response.results.map((r) => r.id)).toEqual([2, 3, 1]);
    });

    it('reports when the maximum number of recipients came back', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse({ count: 500, results: recipientsData.results }));
        const { result } = renderUseFetch('inc');

        await waitFor(() => expect(result.current.maxRecipients).toBe(true));
    });

    it('reports no results when the search finds nothing', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse({ count: 0, results: [] }));
        const { result } = renderUseFetch('zzz');

        await waitFor(() => expect(result.current.noResults).toBe(true));
        expect(result.current.recipients).toEqual([]);
    });

    it('reports the error message when the request fails', async () => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        fetchRecipientsAutocomplete.mockReturnValue({
            promise: Promise.reject(new Error('network down')),
            cancel: jest.fn()
        });
        const { result } = renderUseFetch('acme');

        await waitFor(() => expect(result.current.errorMessage).toBe('network down'));
        expect(result.current.noResults).toBe(false);
        errorSpy.mockRestore();
    });

    it('keeps the previous list while the text is too short to search, and drops it when the text is cleared', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result, rerender } = renderUseFetch('acme');
        await waitFor(() => expect(result.current.recipients).toHaveLength(3));

        rerender({ text: 'ac' });
        expect(result.current.recipients).toHaveLength(3);
        expect(fetchRecipientsAutocomplete).toHaveBeenCalledTimes(1);

        rerender({ text: '' });
        expect(result.current.recipients).toEqual([]);
        expect(result.current.maxRecipients).toBe(false);
    });

    it('cancels the request when the text changes before it finishes', async () => {
        const cancel = jest.fn();
        fetchRecipientsAutocomplete.mockReturnValueOnce({ promise: new Promise(() => {}), cancel });
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result, rerender } = renderUseFetch('acme');

        rerender({ text: 'acmes' });

        await waitFor(() => expect(result.current.recipients).toHaveLength(3));
        expect(cancel).toHaveBeenCalled();
    });
});
