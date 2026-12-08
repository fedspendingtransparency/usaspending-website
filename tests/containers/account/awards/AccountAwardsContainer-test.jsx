/**
 * AccountAwardsContainer-test.jsx
 */

import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { render, waitFor, act } from '@testing-library/react';

import AccountAwardsContainer from 'containers/account/awards/AccountAwardsContainer';
import * as SearchHelper from 'helpers/searchHelper';
import { mockCount, mockAward } from './mockResponses';
import { mockAccount } from '../mockAccount';
import { defaultFilters } from '../defaultFilters';

jest.mock('helpers/searchHelper', () => ({
    performSpendingByAwardSearch: jest.fn(),
    performSpendingByAwardTabCountSearch: jest.fn()
}));

// capture the props handed to the table so the test can trigger a sort like the UI would
let tableProps;
jest.mock('components/search/resultsView/table/ResultsTableSection', () => {
    const MockTable = (props) => {
        tableProps = props;
        return <div data-testid="table" />;
    };
    return MockTable;
});

const resolved = (data) => ({
    promise: Promise.resolve({ data }),
    cancel: jest.fn()
});

const renderContainer = () => {
    const state = { account: { account: mockAccount, filters: defaultFilters } };
    const store = createStore(() => state);
    return render(
        <Provider store={store}>
            <AccountAwardsContainer />
        </Provider>
    );
};

const lastRequest = () => {
    const { calls } = SearchHelper.performSpendingByAwardSearch.mock;
    return calls[calls.length - 1][0];
};

describe('AccountAwardsContainer sorting', () => {
    beforeEach(() => {
        tableProps = null;
        SearchHelper.performSpendingByAwardSearch.mockReset();
        SearchHelper.performSpendingByAwardTabCountSearch.mockReset();
        // echo the requested page back, like the API does
        SearchHelper.performSpendingByAwardSearch.mockImplementation((params) => resolved({
            ...mockAward,
            page_metadata: { ...mockAward.page_metadata, page: params.page }
        }));
        SearchHelper.performSpendingByAwardTabCountSearch.mockImplementation(() => resolved(mockCount));
    });

    it('requests the default sort on load', async () => {
        renderContainer();
        await waitFor(() => expect(SearchHelper.performSpendingByAwardSearch).toHaveBeenCalled());
        await waitFor(() => expect(tableProps.inFlight).toBe(false));

        // one search per load, not one per state change
        expect(SearchHelper.performSpendingByAwardSearch).toHaveBeenCalledTimes(1);
        expect(tableProps.sort).toEqual({ field: 'Award Amount', direction: 'desc' });
        expect(lastRequest().sort).toBe('Award Amount');
        expect(lastRequest().order).toBe('desc');
    });

    it('requests the newly selected sort field and direction, not the previous one', async () => {
        renderContainer();
        await waitFor(() => expect(tableProps.inFlight).toBe(false));

        const before = SearchHelper.performSpendingByAwardSearch.mock.calls.length;
        await act(async () => {
            tableProps.updateSort('Recipient Name', 'asc');
        });

        await waitFor(() => {
            expect(lastRequest().sort).toBe('Recipient Name');
            expect(lastRequest().order).toBe('asc');
        });
        // exactly one request for the sort change, and it was the correct one
        expect(SearchHelper.performSpendingByAwardSearch).toHaveBeenCalledTimes(before + 1);
        expect(tableProps.sort).toEqual({ field: 'Recipient Name', direction: 'asc' });
    });

    it('applies each consecutive sort change on the first request after the change', async () => {
        renderContainer();
        await waitFor(() => expect(tableProps.inFlight).toBe(false));

        await act(async () => {
            tableProps.updateSort('Recipient Name', 'asc');
        });
        await waitFor(() => expect(lastRequest().sort).toBe('Recipient Name'));
        await waitFor(() => expect(tableProps.inFlight).toBe(false));

        await act(async () => {
            tableProps.updateSort('Award Amount', 'desc');
        });
        await waitFor(() => {
            expect(lastRequest().sort).toBe('Award Amount');
            expect(lastRequest().order).toBe('desc');
        });
    });

    it('resets to the first page when the sort changes', async () => {
        renderContainer();
        await waitFor(() => expect(tableProps.inFlight).toBe(false));

        await act(async () => {
            tableProps.setPage(3);
        });
        await waitFor(() => expect(lastRequest().page).toBe(3));

        await act(async () => {
            tableProps.updateSort('Recipient Name', 'asc');
        });
        await waitFor(() => {
            expect(lastRequest().sort).toBe('Recipient Name');
            expect(lastRequest().page).toBe(1);
        });
        expect(tableProps.page).toBe(1);
    });

    it('sends one request per next page load', async () => {
        renderContainer();
        await waitFor(() => expect(tableProps.inFlight).toBe(false));

        const before = SearchHelper.performSpendingByAwardSearch.mock.calls.length;
        await act(async () => {
            tableProps.loadNextPage();
        });
        await waitFor(() => expect(lastRequest().page).toBe(2));
        expect(SearchHelper.performSpendingByAwardSearch).toHaveBeenCalledTimes(before + 1);
    });
});
