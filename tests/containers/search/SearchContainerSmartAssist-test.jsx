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
import { setResult } from 'redux/actions/search/searchViewActions';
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

describe('SearchContainer with a filter search result', () => {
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

    it('puts the filter search result in the URL and does not call /filter', async () => {
        const store = setup();

        act(() => {
            store.dispatch(setResult('sa123'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });

        await waitFor(() => expect(hashInUrl()).toEqual('sa123'));
        expect(generateSpy).not.toHaveBeenCalled();
        expect(store.getState().appliedFilters._empty).toBe(false);
    });

    it('strips dashes from the filter search result in the URL hash', async () => {
        const store = setup();

        act(() => {
            store.dispatch(setResult('1234-abcd-5678'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });

        await waitFor(() => expect(hashInUrl()).toEqual('1234abcd5678'));
        expect(generateSpy).not.toHaveBeenCalled();
    });

    it('uses the filter search result once, then generates a hash when the restored filters change', async () => {
        const store = setup();

        act(() => {
            store.dispatch(setResult('sa123'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });
        await waitFor(() => expect(hashInUrl()).toEqual('sa123'));
        expect(store.getState().searchView.result).toBeNull();

        act(() => {
            store.dispatch(restoreHashedFilters(filtersWith(['B'])));
        });

        await waitFor(() => expect(generateSpy).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(hashInUrl()).toEqual('generated-hash'));
    });

    it('uses the filter search result of a second search whose filters are identical to the first', async () => {
        const store = setup();

        act(() => {
            store.dispatch(setResult('sa123'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });
        await waitFor(() => expect(hashInUrl()).toEqual('sa123'));

        act(() => {
            store.dispatch(setResult('sa456'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });

        await waitFor(() => expect(hashInUrl()).toEqual('sa456'));
        expect(generateSpy).not.toHaveBeenCalled();
    });

    it('uses the filter search result of a second search whose filters differ from the first', async () => {
        const store = setup();

        act(() => {
            store.dispatch(setResult('sa123'));
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });
        await waitFor(() => expect(hashInUrl()).toEqual('sa123'));

        act(() => {
            store.dispatch(setResult('sa456'));
            store.dispatch(restoreHashedFilters(filtersWith(['B'])));
        });

        await waitFor(() => expect(hashInUrl()).toEqual('sa456'));
        // give any (unexpected) hash request time to land
        await act(async () => {
            await Promise.resolve();
        });
        expect(generateSpy).not.toHaveBeenCalled();
        expect(hashInUrl()).toEqual('sa456');
    });

    it('generates a hash through /filter when there is no filter search result', async () => {
        const store = setup();

        act(() => {
            store.dispatch(restoreHashedFilters(filtersWith(['A'])));
        });

        await waitFor(() => expect(generateSpy).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(hashInUrl()).toEqual('generated-hash'));
    });
});
