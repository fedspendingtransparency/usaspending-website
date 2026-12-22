/**
 * useResultsCount-test.jsx
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import * as SearchHelper from 'helpers/searchHelper';
import { initialState } from 'redux/reducers/search/searchFiltersReducer';
import useResultsCount from 'containers/search/resultsView/useResultsCount';

jest.mock('helpers/searchHelper', () => ({
    areFiltersEqual: jest.fn(),
    performSpendingByAwardTabCountSearch: jest.fn()
}));

const response = { data: { results: { contracts: 3 } } };

const createWrapper = () => {
    // mirrors the defaults set in app.jsx, except retries are off
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: Infinity,
                refetchOnWindowFocus: false,
                refetchOnMount: false,
                retry: false
            }
        }
    });
    // eslint-disable-next-line react/prop-types,react/display-name
    return ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
};

const overrideFilters = { tas_codes: [{ aid: '089', main: '0208' }] };

beforeEach(() => {
    jest.clearAllMocks();
    SearchHelper.areFiltersEqual.mockReturnValue(false);
    SearchHelper.performSpendingByAwardTabCountSearch
        .mockReturnValue({ promise: Promise.resolve(response), cancel: jest.fn() });
});

describe('useResultsCount', () => {
    it('derives the request filters from the search filters by default', async () => {
        const { result } = renderHook(
            () => useResultsCount(initialState, 'awards'),
            { wrapper: createWrapper() }
        );

        await waitFor(() => expect(result.current.data).toEqual(response));
        const [params] = SearchHelper.performSpendingByAwardTabCountSearch.mock.calls[0];
        expect(params.spending_level).toBe('awards');
        expect(params.auditTrail).toBe('Results View - Tab Counts');
        expect(params.filters).toBeDefined();
        expect(params.filters.tas_codes).toBeUndefined();
    });

    it('sends the override filters as-is instead of deriving them', async () => {
        const { result } = renderHook(
            () => useResultsCount(initialState, 'awards', undefined, overrideFilters),
            { wrapper: createWrapper() }
        );

        await waitFor(() => expect(result.current.data).toEqual(response));
        const [params] = SearchHelper.performSpendingByAwardTabCountSearch.mock.calls[0];
        expect(params.filters).toBe(overrideFilters);
    });

    it('stays disabled when the filters are default and a hash is present', () => {
        SearchHelper.areFiltersEqual.mockReturnValue(true);
        renderHook(
            () => useResultsCount(initialState, 'awards', 'abc123'),
            { wrapper: createWrapper() }
        );

        expect(SearchHelper.performSpendingByAwardTabCountSearch).not.toHaveBeenCalled();
    });

    it('runs with override filters even if the search filters are default and a hash is present', async () => {
        SearchHelper.areFiltersEqual.mockReturnValue(true);
        const { result } = renderHook(
            () => useResultsCount(initialState, 'awards', 'abc123', overrideFilters),
            { wrapper: createWrapper() }
        );

        await waitFor(() => expect(result.current.data).toEqual(response));
    });

    it('does not refetch cached counts for the same filters', async () => {
        const wrapper = createWrapper();
        const { result, unmount } = renderHook(
            () => useResultsCount(initialState, 'awards'),
            { wrapper }
        );
        await waitFor(() => expect(result.current.data).toEqual(response));
        unmount();

        const second = renderHook(() => useResultsCount(initialState, 'awards'), { wrapper });

        expect(second.result.current.data).toEqual(response);
        expect(SearchHelper.performSpendingByAwardTabCountSearch).toHaveBeenCalledTimes(1);
    });

    it('requests separate counts per spending level', async () => {
        const wrapper = createWrapper();
        const { result, rerender } = renderHook(
            ({ level }) => useResultsCount(initialState, level),
            { wrapper, initialProps: { level: 'awards' } }
        );
        await waitFor(() => expect(result.current.data).toEqual(response));

        rerender({ level: 'subawards' });

        await waitFor(() => expect(
            SearchHelper.performSpendingByAwardTabCountSearch
        ).toHaveBeenCalledTimes(2));
        expect(SearchHelper.performSpendingByAwardTabCountSearch.mock.calls[1][0].spending_level)
            .toBe('subawards');
    });

    it('returns the error when the request fails', async () => {
        SearchHelper.performSpendingByAwardTabCountSearch.mockReturnValue({
            promise: Promise.reject(new Error('nope')),
            cancel: jest.fn()
        });
        const { result } = renderHook(
            () => useResultsCount(initialState, 'awards'),
            { wrapper: createWrapper() }
        );

        await waitFor(() => expect(result.current.error).toEqual(new Error('nope')));
    });
});
