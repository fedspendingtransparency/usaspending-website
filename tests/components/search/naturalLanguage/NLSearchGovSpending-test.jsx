/**
 * @jest-environment jsdom
 */

import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { render, waitFor } from '@testing-library/react';

import reducer from 'redux/reducers/index';
import * as searchHelper from 'helpers/searchHelper';
import NLSearchGovSpending from 'components/search/naturalLanguage/NLSearchGovSpending';
import { mockFilters } from '../../../containers/search/mockSearchHashes';

// matches the shape returned by the real hook: already-parsed stream messages
const mockNLData = [{ type: 'search_complete', result: 'nl-hash' }];

jest.mock('components/search/collapsibleSidebar/useRequestNLSearch', () => jest.fn(() => ({
    parsedData: mockNLData,
    fetchNLSearch: jest.fn(),
    clearNLCache: jest.fn(),
    isFetching: false
})));

const mockHashResponse = (filter) => jest.spyOn(searchHelper, 'restoreUrlHash').mockReturnValue({
    promise: Promise.resolve({ data: { filter } }),
    cancel: jest.fn()
});

const setup = (store) => render(
    <Provider store={store}>
        <MemoryRouter initialEntries={['/search']}>
            <NLSearchGovSpending />
        </MemoryRouter>
    </Provider>
);

describe('NLSearchGovSpending', () => {
    afterEach(() => jest.restoreAllMocks());

    it('restores the filters and stores the filter search result to use as the URL hash', async () => {
        const spy = mockHashResponse(mockFilters.filter);
        const store = createStore(reducer);

        setup(store);

        await waitFor(() => expect(store.getState().searchView.result).toEqual('nl-hash'));
        expect(spy).toHaveBeenCalledWith({ hash: 'nl-hash' });
        expect(store.getState().appliedFilters.filters.keyword).toBeDefined();
    });

    it('does not store a filter search result when no filters are selected', async () => {
        const spy = mockHashResponse({ ...mockFilters.filter, filters: {} });
        const store = createStore(reducer, {
            searchView: { ...reducer(undefined, { type: 'init' }).searchView, result: 'old-id' }
        });

        setup(store);

        await waitFor(() => expect(spy).toHaveBeenCalled());
        await waitFor(() => expect(store.getState().searchView.result).toBeNull());
    });

    it('clears a previous filter search result when the hash response cannot be parsed', async () => {
        jest.spyOn(console, 'info').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
        const spy = mockHashResponse({ ...mockFilters.filter, version: 'not-the-current-version' });
        const store = createStore(reducer, {
            searchView: { ...reducer(undefined, { type: 'init' }).searchView, result: 'old-id' }
        });

        setup(store);

        await waitFor(() => expect(spy).toHaveBeenCalled());
        await waitFor(() => expect(store.getState().searchView.result).toBeNull());
    });
});
