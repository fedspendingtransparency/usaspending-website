/**
 * @jest-environment jsdom
 */

import React from 'react';
import { Set } from 'immutable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@test-utils';

import * as SearchHelper from 'helpers/searchHelper';
import { awardTypeGroups } from 'dataMapping/search/awardType';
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
    // eslint-disable-next-line react/prop-types,react/display-name
    return ({ tableTypes, currentType, inFlight, error, results, switchTab }) => (
        <div>
            <div data-testid="current-type">{currentType}</div>
            <div data-testid="in-flight">{`${inFlight}`}</div>
            <div data-testid="error">{`${error}`}</div>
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
        </div>
    );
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

const mockCountResponse = (response) => {
    SearchHelper.performSpendingByAwardTabCountSearch
        .mockReturnValue({ promise: Promise.resolve(response), cancel: jest.fn() });
};

// the nearest QueryClientProvider wins, so this replaces the one in @test-utils and lets failed
// requests surface immediately instead of retrying
const renderContainer = () => render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <AccountAwardsContainer />
    </QueryClientProvider>,
    { initialState: initialAccountState }
);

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
});
