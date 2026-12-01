/**
 * @jest-environment jsdom
 */

import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import reducer from 'redux/reducers/index';
import * as searchHelper from 'helpers/searchHelper';
import { restoreHashedFilters } from 'redux/actions/search/searchHashActions';
import { setSmartAssistSearchId } from 'redux/actions/search/searchViewActions';
import SearchContainer from 'containers/search/SearchContainer';
import { mockFilters } from './mockSearchHashes';

jest.mock('components/search/SearchPage', () => jest.fn(() => null));
jest.mock('containers/search/useRequestDownloadCount', () => jest.fn(() => ({
    awardsCount: 0,
    subawardsCount: 0,
    transactionsCount: 0,
    downloadInFlight: false,
    downloadAvailable: false
})));

const filtersWith = (awardType) => searchHelper.parseRemoteFilters({
    ...mockFilters.filter,
    filters: { ...mockFilters.filter.filters, awardType }
});

// renders the current query string so tests can read the URL
const LocationProbe = () => <span data-testid="search">{useLocation().search}</span>;

const setup = () => {
    const store = createStore(reducer);
    const queryClient = new QueryClient();
    render(
        <QueryClientProvider client={queryClient}>
            <Provider store={store}>
                <MemoryRouter initialEntries={['/search']}>
                    <LocationProbe />
                    <SearchContainer />
                </MemoryRouter>
            </Provider>
        </QueryClientProvider>
    );
    return store;
};

const hashInUrl = () => new URLSearchParams(screen.getByTestId('search').textContent).get('hash');

describe('SearchContainer with a Smart Assist search id', () => {
    let generateSpy;

    beforeEach(() => {
        generateSpy = jest.spyOn(searchHelper, 'generateUrlHash').mockReturnValue({
            promise: Promise.resolve({ data: { hash: 'generated-hash' } }),
            cancel: jest.fn()
        });
        jest.spyOn(searchHelper, 'restoreUrlHash').mockReturnValue({
            promise: new Promise(() => {}),
            cancel: jest.fn()
        });
    });
    afterEach(() => jest.restoreAllMocks());

    it('puts the Smart Assist search id in the URL and does not call /filter', async () => {
        const store = setup();

        act(() => {
            store.dispatch(setSmartAssistSearchId('sa-123'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });

        await waitFor(() => expect(hashInUrl()).toEqual('sa-123'));
        expect(generateSpy).not.toHaveBeenCalled();
        expect(store.getState().appliedFilters._empty).toBe(false);
    });

    it('still does not call /filter when the restored filters change again', async () => {
        const store = setup();

        act(() => {
            store.dispatch(setSmartAssistSearchId('sa-123'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });
        await waitFor(() => expect(hashInUrl()).toEqual('sa-123'));

        act(() => {
            store.dispatch(restoreHashedFilters(filtersWith(['B'])));
        });

        // give any (unexpected) hash request time to land
        await act(async () => {
            await Promise.resolve();
        });
        expect(generateSpy).not.toHaveBeenCalled();
        expect(hashInUrl()).toEqual('sa-123');
    });

    it('generates a hash through /filter when there is no Smart Assist search id', async () => {
        const store = setup();

        act(() => {
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });

        await waitFor(() => expect(generateSpy).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(hashInUrl()).toEqual('generated-hash'));
    });
});
