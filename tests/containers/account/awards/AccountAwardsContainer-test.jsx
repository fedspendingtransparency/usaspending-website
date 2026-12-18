/**
 * @jest-environment jsdom
 */

import React from 'react';
import { Set } from 'immutable';
import { createStore } from 'redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@test-utils';

import * as SearchHelper from 'helpers/searchHelper';
import { awardTypeGroups } from 'dataMapping/search/awardType';
import { defaultSort } from 'dataMapping/search/awardTableColumns';
import reducer from 'redux/reducers/index';
import { updateTimePeriod } from 'redux/actions/account/accountFilterActions';
import { initialState } from 'redux/reducers/account/accountReducer';
import AccountAwardsContainer from 'containers/account/awards/AccountAwardsContainer';
import { mockReduxAccount } from '../mockAccount';

jest.mock('helpers/searchHelper', () => ({
    areFiltersEqual: jest.fn(() => false),
    performSpendingByAwardTabCountSearch: jest.fn(),
    performSpendingByAwardSearch: jest.fn(),
    performSpendingBySubawardGrouped: jest.fn()
}));

jest.mock('helpers/textMeasurement', () => ({
    measureTableHeader: () => 100
}));

// the real table is heavy and covered elsewhere; this stub exposes what the container passes it
jest.mock('components/search/resultsView/table/ResultsTableSection', () => {
    /* eslint-disable react/prop-types,react/display-name */
    return ({
        tableTypes, currentType, inFlight, error, results, switchTab, sort, page, resultsCount,
        columns, updateSort, loadNextPage
    }) => (
        <div>
            <div data-testid="current-type">{currentType}</div>
            <div data-testid="in-flight">{`${inFlight}`}</div>
            <div data-testid="error">{`${error}`}</div>
            <div data-testid="page">{page}</div>
            <div data-testid="sort">{`${sort.field}|${sort.direction}`}</div>
            <div data-testid="results-count">{`${resultsCount}`}</div>
            <div data-testid="columns">{columns.visibleOrder.join(',')}</div>
            <div data-testid="results">
                {results.map((result) => result.generated_internal_id).join(',')}
            </div>
            {tableTypes.map((type) => (
                <button
                    key={type.internal}
                    type="button"
                    disabled={type.disabled}
                    onClick={() => switchTab(type.internal)}>
                    {`${type.label} (${type.count})`}
                </button>
            ))}
            <button type="button" onClick={loadNextPage}>next page</button>
            <button type="button" onClick={() => updateSort('Award Amount', 'asc')}>sort amount</button>
            <button type="button" onClick={() => updateSort('Not A Column', 'asc')}>sort unknown</button>
        </div>
    );
    /* eslint-enable react/prop-types,react/display-name */
});

const initialAccountState = {
    account: {
        ...initialState,
        account: mockReduxAccount,
        filters: { ...initialState.filters, fy: new Set(['2020']) }
    }
};

const counts = (overrides = {}) => ({
    data: {
        results: {
            contracts: 0, idvs: 0, grants: 0, direct_payments: 0, loans: 0, other: 0, ...overrides
        }
    }
});

const rows = {
    data: {
        results: [{ generated_internal_id: 'CONT_AWD_1/2' }, { generated_internal_id: 'CONT_AWD_3' }],
        page_metadata: { page: 1, hasNext: false }
    }
};

const rowsWithNextPage = {
    data: {
        ...rows.data,
        page_metadata: { page: 1, hasNext: true }
    }
};

const mockCountResponse = (response) => {
    SearchHelper.performSpendingByAwardTabCountSearch
        .mockReturnValue({ promise: Promise.resolve(response), cancel: jest.fn() });
};

// the nearest QueryClientProvider wins, so this replaces the one in @test-utils and lets failed
// requests surface immediately instead of retrying
const renderContainer = (store = createStore(reducer, initialAccountState)) => ({
    store,
    ...render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <AccountAwardsContainer />
        </QueryClientProvider>,
        { store }
    )
});

const waitForIdle = () => waitFor(
    () => expect(screen.getByTestId('in-flight')).toHaveTextContent('false')
);

const lastSearchParams = () => SearchHelper.performSpendingByAwardSearch.mock.calls.at(-1)[0];

describe('AccountAwardsContainer', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        SearchHelper.performSpendingByAwardSearch
            .mockReturnValue({ promise: Promise.resolve(rows), cancel: jest.fn() });
    });

    it('requests tab counts scoped to the federal account', async () => {
        mockCountResponse(counts({ contracts: 2 }));
        renderContainer();

        await waitFor(() => expect(
            SearchHelper.performSpendingByAwardTabCountSearch
        ).toHaveBeenCalledTimes(1));

        const [{ filters, spending_level: spendingLevel }] =
            SearchHelper.performSpendingByAwardTabCountSearch.mock.calls[0];
        expect(spendingLevel).toBe('awards');
        expect(filters.tas_codes).toEqual([{ aid: '089', main: '0208' }]);
        expect(filters.time_period).toHaveLength(1);
    });

    it('does not request rows until the counts have loaded', async () => {
        SearchHelper.performSpendingByAwardTabCountSearch
            .mockReturnValue({ promise: new Promise(() => {}), cancel: jest.fn() });
        renderContainer();

        expect(screen.getByTestId('in-flight')).toHaveTextContent('true');
        expect(SearchHelper.performSpendingByAwardSearch).not.toHaveBeenCalled();
    });

    it('renders the counts on the tabs and disables empty tabs', async () => {
        mockCountResponse(counts({ contracts: 2, loans: 5 }));
        renderContainer();

        const loans = await screen.findByRole('button', { name: 'Loans (5)' });
        // tabs stay disabled while the rows are loading
        await waitFor(() => expect(loans).toBeEnabled());
        expect(screen.getByRole('button', { name: 'Grants (0)' })).toBeDisabled();
    });

    it('selects the first tab with results and requests only that award type', async () => {
        mockCountResponse(counts({ grants: 3, loans: 5 }));
        renderContainer();

        await waitFor(() => expect(screen.getByTestId('current-type')).toHaveTextContent('grants'));
        await waitFor(() => expect(SearchHelper.performSpendingByAwardSearch).toHaveBeenCalled());

        const [params] = SearchHelper.performSpendingByAwardSearch.mock.calls[0];
        expect(params.filters.award_type_codes).toEqual(awardTypeGroups.grants);
        expect(params.filters.tas_codes).toEqual([{ aid: '089', main: '0208' }]);
        expect(params.spending_level).toBe('awards');
        expect(params.page).toBe(1);
    });

    it('falls back to the first tab when every count is zero', async () => {
        mockCountResponse(counts());
        renderContainer();

        await waitFor(() => expect(screen.getByTestId('in-flight')).toHaveTextContent('false'));
        expect(screen.getByTestId('current-type')).toHaveTextContent('contracts');
    });

    it('shows the encoded award ids returned by the search', async () => {
        mockCountResponse(counts({ contracts: 2 }));
        renderContainer();

        await waitFor(() => expect(screen.getByTestId('results'))
            .toHaveTextContent('CONT_AWD_1%2F2,CONT_AWD_3'));
    });

    it('requests the new award type when a tab is clicked', async () => {
        mockCountResponse(counts({ contracts: 2, loans: 5 }));
        renderContainer();

        const loans = await screen.findByRole('button', { name: 'Loans (5)' });
        await waitFor(() => expect(loans).toBeEnabled());
        fireEvent.click(loans);

        await waitFor(() => expect(screen.getByTestId('current-type')).toHaveTextContent('loans'));
        await waitFor(() => {
            const lastCall = SearchHelper.performSpendingByAwardSearch.mock.calls.at(-1)[0];
            expect(lastCall.filters.award_type_codes).toEqual(awardTypeGroups.loans);
        });
    });

    it('shows an error when the count request fails', async () => {
        SearchHelper.performSpendingByAwardTabCountSearch.mockReturnValue({
            promise: Promise.reject(new Error('nope')),
            cancel: jest.fn()
        });
        renderContainer();

        await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('true'));
    });

    it('shows an error when the row request fails', async () => {
        mockCountResponse(counts({ contracts: 2 }));
        SearchHelper.performSpendingByAwardSearch.mockReturnValue({
            promise: Promise.reject(new Error('nope')),
            cancel: jest.fn()
        });
        renderContainer();

        await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('true'));
    });

    it('requests the visible columns plus the recipient ids and passes the tab count along', async () => {
        mockCountResponse(counts({ contracts: 2 }));
        renderContainer();
        await waitForIdle();

        expect(screen.getByTestId('results-count')).toHaveTextContent('2');
        expect(screen.getByTestId('columns').textContent.split(',').length).toBeGreaterThan(1);
        const { fields } = lastSearchParams();
        expect(fields).toEqual(expect.arrayContaining(['recipient_id', 'prime_award_recipient_id']));
        expect(fields.length).toBeGreaterThan(2);
    });

    describe('paging and sorting', () => {
        beforeEach(() => {
            mockCountResponse(counts({ contracts: 30, loans: 5 }));
            SearchHelper.performSpendingByAwardSearch
                .mockReturnValue({ promise: Promise.resolve(rowsWithNextPage), cancel: jest.fn() });
        });

        it('requests the next page when more are available', async () => {
            renderContainer();
            await waitForIdle();

            fireEvent.click(screen.getByRole('button', { name: 'next page' }));

            await waitFor(() => expect(lastSearchParams().page).toBe(2));
            expect(screen.getByTestId('page')).toHaveTextContent('2');
        });

        it('does not request another page when the last page is loaded', async () => {
            SearchHelper.performSpendingByAwardSearch
                .mockReturnValue({ promise: Promise.resolve(rows), cancel: jest.fn() });
            renderContainer();
            await waitForIdle();

            fireEvent.click(screen.getByRole('button', { name: 'next page' }));

            expect(screen.getByTestId('page')).toHaveTextContent('1');
            expect(SearchHelper.performSpendingByAwardSearch).toHaveBeenCalledTimes(1);
        });

        it('goes back to page 1 when the tab changes', async () => {
            renderContainer();
            await waitForIdle();
            fireEvent.click(screen.getByRole('button', { name: 'next page' }));
            await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent('2'));
            await waitForIdle();

            fireEvent.click(screen.getByRole('button', { name: 'Loans (5)' }));

            await waitFor(() => expect(screen.getByTestId('current-type')).toHaveTextContent('loans'));
            expect(screen.getByTestId('page')).toHaveTextContent('1');
            await waitFor(() => expect(lastSearchParams().page).toBe(1));
        });

        it('sorts by the requested column and goes back to page 1', async () => {
            renderContainer();
            await waitForIdle();
            fireEvent.click(screen.getByRole('button', { name: 'next page' }));
            await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent('2'));
            await waitForIdle();

            fireEvent.click(screen.getByRole('button', { name: 'sort amount' }));

            await waitFor(() => expect(lastSearchParams()).toMatchObject({
                sort: 'Award Amount', order: 'asc', page: 1
            }));
            expect(screen.getByTestId('sort')).toHaveTextContent('Award Amount|asc');
        });

        it('falls back to the tab default sort when the requested column is not in the table', async () => {
            renderContainer();
            await waitForIdle();

            fireEvent.click(screen.getByRole('button', { name: 'sort unknown' }));

            await waitFor(() => expect(lastSearchParams().sort).toBe(defaultSort('contracts')));
            expect(screen.getByTestId('sort')).not.toHaveTextContent('Not A Column');
        });
    });

    describe('when the filters change', () => {
        it('requests new counts and returns to the default tab on page 1', async () => {
            mockCountResponse(counts({ contracts: 30, loans: 5 }));
            SearchHelper.performSpendingByAwardSearch
                .mockReturnValue({ promise: Promise.resolve(rowsWithNextPage), cancel: jest.fn() });
            const { store } = renderContainer();
            await waitForIdle();

            // move away from the default tab and page
            fireEvent.click(screen.getByRole('button', { name: 'Loans (5)' }));
            await waitFor(() => expect(screen.getByTestId('current-type')).toHaveTextContent('loans'));
            await waitForIdle();
            fireEvent.click(screen.getByRole('button', { name: 'next page' }));
            await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent('2'));
            await waitForIdle();
            expect(SearchHelper.performSpendingByAwardTabCountSearch).toHaveBeenCalledTimes(1);

            act(() => {
                store.dispatch(updateTimePeriod({
                    dateType: 'fy', fy: new Set(['2021']), startDate: null, endDate: null
                }));
            });

            await waitFor(() => expect(
                SearchHelper.performSpendingByAwardTabCountSearch
            ).toHaveBeenCalledTimes(2));
            const [first, second] = SearchHelper.performSpendingByAwardTabCountSearch.mock.calls
                .map(([params]) => params.filters.time_period);
            expect(second).not.toEqual(first);

            await waitFor(() => expect(screen.getByTestId('current-type')).toHaveTextContent('contracts'));
            expect(screen.getByTestId('page')).toHaveTextContent('1');
            await waitFor(() => expect(lastSearchParams()).toMatchObject({ page: 1 }));
        });
    });
});
