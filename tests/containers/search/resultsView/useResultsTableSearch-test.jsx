/**
 * useResultsTableSearch-test.jsx
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import * as SearchHelper from 'helpers/searchHelper';
import { awardTypeGroups } from 'dataMapping/search/awardType';
import { initialState } from 'redux/reducers/search/searchFiltersReducer';
import useResultsTableSearch from 'containers/search/resultsView/useResultsTableSearch';

jest.mock('helpers/searchHelper', () => ({
    performSpendingByAwardSearch: jest.fn(),
    performSpendingBySubawardGrouped: jest.fn()
}));

const response = {
    data: {
        results: [{ generated_internal_id: 'CONT_AWD_1/2' }],
        page_metadata: { page: 1, hasNext: true }
    }
};

const columns = {
    contracts: { visibleOrder: ['Award ID', 'Award Amount'] }
};

const sort = { field: 'Award Amount', direction: 'asc' };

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

const overrideFilters = {
    tas_codes: [{ aid: '089', main: '0208' }],
    award_type_codes: awardTypeGroups.contracts
};

const run = (overrides = {}, wrapper = createWrapper()) => {
    const args = {
        searchFilters: initialState,
        tableType: 'contracts',
        spendingLevel: 'awards',
        limit: 10,
        searchOrder: sort,
        grouped: false,
        page: 1,
        columns,
        filtersOverride: undefined,
        ...overrides
    };

    return renderHook(() => useResultsTableSearch(
        args.searchFilters,
        args.tableType,
        args.spendingLevel,
        args.limit,
        args.searchOrder,
        args.grouped,
        args.page,
        args.columns,
        args.filtersOverride
    ), { wrapper });
};

beforeEach(() => {
    jest.clearAllMocks();
    SearchHelper.performSpendingByAwardSearch
        .mockReturnValue({ promise: Promise.resolve(response), cancel: jest.fn() });
    SearchHelper.performSpendingBySubawardGrouped
        .mockReturnValue({ promise: Promise.resolve(response), cancel: jest.fn() });
});

describe('useResultsTableSearch', () => {
    describe('with the search page filters', () => {
        it('requests the table type award codes, visible fields, sort and paging', async () => {
            const { result } = run();

            await waitFor(() => expect(result.current.isLoading).toBe(false));
            const [params] = SearchHelper.performSpendingByAwardSearch.mock.calls[0];
            expect(params.filters.award_type_codes).toEqual(awardTypeGroups.contracts);
            expect(params).toMatchObject({
                limit: 10, page: 1, sort: 'Award Amount', order: 'asc', spending_level: 'awards'
            });
            expect(params.fields).toEqual(expect.arrayContaining(['recipient_id']));
        });

        it('returns the encoded results, total and paging flags', async () => {
            const { result } = run();

            await waitFor(() => expect(result.current.isLoading).toBe(false));
            expect(result.current.results).toEqual([{ generated_internal_id: 'CONT_AWD_1%2F2' }]);
            expect(result.current.total).toBe(1);
            expect(result.current.page).toBe(1);
            expect(result.current.lastPage).toBe(false);
        });

        it('stays disabled until the columns for the table type are known', () => {
            const { result } = run({ columns: {} });

            expect(SearchHelper.performSpendingByAwardSearch).not.toHaveBeenCalled();
            expect(result.current.results).toEqual([]);
            // a disabled query must not report loading, or the table spinner never stops
            expect(result.current.isLoading).toBe(false);
        });

        it('uses the grouped subaward search when grouped', async () => {
            const { result } = run({
                grouped: true,
                spendingLevel: 'subawards',
                tableType: 'subcontracts',
                columns: { subcontracts: { visibleOrder: ['Sub-Award ID'] } }
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));
            expect(SearchHelper.performSpendingBySubawardGrouped).toHaveBeenCalledTimes(1);
            expect(SearchHelper.performSpendingByAwardSearch).not.toHaveBeenCalled();
        });
    });

    describe('with override filters', () => {
        it('sends the override filters as-is instead of deriving them', async () => {
            const { result } = run({ filtersOverride: overrideFilters });

            await waitFor(() => expect(result.current.isLoading).toBe(false));
            const [params] = SearchHelper.performSpendingByAwardSearch.mock.calls[0];
            expect(params.filters).toBe(overrideFilters);
        });

        it('stays disabled while the override is null', () => {
            const { result } = run({ filtersOverride: null });

            expect(SearchHelper.performSpendingByAwardSearch).not.toHaveBeenCalled();
            expect(result.current.results).toEqual([]);
            expect(result.current.isLoading).toBe(false);
        });

        it('requests again when the override changes', async () => {
            const wrapper = createWrapper();
            const { result, rerender } = renderHook(
                ({ filtersOverride }) => useResultsTableSearch(
                    initialState, 'contracts', 'awards', 10, sort, false, 1, columns, filtersOverride
                ),
                { wrapper, initialProps: { filtersOverride: overrideFilters } }
            );
            await waitFor(() => expect(result.current.isLoading).toBe(false));

            rerender({
                filtersOverride: { ...overrideFilters, tas_codes: [{ aid: '012', main: '3456' }] }
            });

            await waitFor(() => expect(
                SearchHelper.performSpendingByAwardSearch
            ).toHaveBeenCalledTimes(2));
            expect(SearchHelper.performSpendingByAwardSearch.mock.calls[1][0].filters.tas_codes)
                .toEqual([{ aid: '012', main: '3456' }]);
        });
    });

    it('returns the error when the request fails', async () => {
        SearchHelper.performSpendingByAwardSearch.mockReturnValue({
            promise: Promise.reject(new Error('nope')),
            cancel: jest.fn()
        });
        const { result } = run({ filtersOverride: overrideFilters });

        await waitFor(() => expect(result.current.error).toEqual(new Error('nope')));
    });
});
