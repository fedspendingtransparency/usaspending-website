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
            recipientResults: undefined,
            recipientError: null,
            isLoadingRecipients: false,
            recipientsSuccess: false
        });
    });

    it('does not search text that is under 3 characters once the spaces around it are ignored', () => {
        ['   ', 'ab ', ' ab', '  a  '].forEach((text) => {
            const { result } = renderUseFetch(text);
            expect(result.current.isLoadingRecipients).toBe(false);
        });

        expect(fetchRecipientsAutocomplete).not.toHaveBeenCalled();
    });

    it('searches for the text without the spaces around it', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result } = renderUseFetch('  acme ');

        await waitFor(() => expect(result.current.recipientsSuccess).toBe(true));
        expect(fetchRecipientsAutocomplete).toHaveBeenCalledWith({ search_text: 'acme', limit: 500 });
    });

    it('is loading while the search runs, then has the results', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result } = renderUseFetch('acme');

        expect(result.current.isLoadingRecipients).toBe(true);
        expect(result.current.recipientResults).toBeUndefined();

        await waitFor(() => expect(result.current.recipientsSuccess).toBe(true));
        expect(result.current.isLoadingRecipients).toBe(false);
        expect(result.current.recipientResults.count).toBe(3);
    });

    it('returns the recipients alphabetically by name, including those that only have a recipient_name', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result } = renderUseFetch('corp');

        await waitFor(() => expect(result.current.recipientResults).toBeDefined());
        expect(result.current.recipientResults.recipients.map((r) => r.id)).toEqual([3, 1, 2]);
    });

    it('does not reorder the response it was given', async () => {
        const response = { count: recipientsData.count, results: [...recipientsData.results] };
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(response));
        const { result } = renderUseFetch('corp');

        await waitFor(() => expect(result.current.recipientResults).toBeDefined());
        expect(response.results.map((r) => r.id)).toEqual([2, 3, 1]);
    });

    it('returns the same recipients array on every render until the results change', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result, rerender } = renderUseFetch('corp');

        await waitFor(() => expect(result.current.recipientResults).toBeDefined());
        const first = result.current.recipientResults.recipients;
        rerender({ text: 'corp' });

        expect(result.current.recipientResults.recipients).toBe(first);
    });

    it('returns an empty recipients list for a response with no results', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse({ count: 0 }));
        const { result } = renderUseFetch('zzz');

        await waitFor(() => expect(result.current.recipientsSuccess).toBe(true));
        expect(result.current.recipientResults).toEqual({ recipients: [], count: 0 });
    });

    it('returns the error when the request fails', async () => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        fetchRecipientsAutocomplete.mockReturnValue({
            promise: Promise.reject(new Error('network down')),
            cancel: jest.fn()
        });
        const { result } = renderUseFetch('acme');

        await waitFor(() => expect(result.current.recipientError).toBeInstanceOf(Error));
        expect(result.current.recipientError.message).toBe('network down');
        expect(result.current.recipientsSuccess).toBe(false);
        expect(result.current.isLoadingRecipients).toBe(false);
        errorSpy.mockRestore();
    });

    it('keeps the previous results while the text is too short to search, and drops them when the text is cleared', async () => {
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result, rerender } = renderUseFetch('acme');
        await waitFor(() => expect(result.current.recipientResults).toBeDefined());

        rerender({ text: 'ac' });
        expect(result.current.recipientResults.recipients).toHaveLength(3);
        expect(fetchRecipientsAutocomplete).toHaveBeenCalledTimes(1);

        rerender({ text: '' });
        expect(result.current.recipientResults).toBeUndefined();
        expect(result.current.recipientsSuccess).toBe(false);
    });

    it('cancels the request when the text changes before it finishes', async () => {
        const cancel = jest.fn();
        fetchRecipientsAutocomplete.mockReturnValueOnce({ promise: new Promise(() => {}), cancel });
        fetchRecipientsAutocomplete.mockReturnValue(mockResponse(recipientsData));
        const { result, rerender } = renderUseFetch('acme');

        rerender({ text: 'acmes' });

        await waitFor(() => expect(result.current.recipientResults).toBeDefined());
        expect(cancel).toHaveBeenCalled();
    });
});
