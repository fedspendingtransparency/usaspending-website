/**
 * @jest-environment jsdom
 */

import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { render, waitFor, fireEvent } from '@testing-library/react';

import reducer from 'redux/reducers/index';
import * as searchHelper from 'helpers/searchHelper';
import NLSearchGovSpending from 'components/search/naturalLanguage/NLSearchGovSpending';
import { mockFilters } from '../../../containers/search/mockSearchHashes';

// Matches the real hook: the cache already holds a completed stream when the widget mounts (it is
// shared with the sidebar), but the widget only sees new data once it starts a request.
const mockNLData = [{ type: 'search_complete', result: 'nl-hash' }];
let mockHasCachedData = false;

// the icon sprite download rejects in jsdom and fails the test
jest.mock('components/sharedComponents/icons/Icons', () => ({ Close: () => null }));

jest.mock('components/search/collapsibleSidebar/useRequestNLSearch', () => jest.fn(() => {
    // eslint-disable-next-line global-require
    const { useState } = require('react');
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [started, setStarted] = useState(false);
    return {
        parsedData: (started || mockHasCachedData) ? mockNLData : undefined,
        fetchNLSearch: () => setStarted(true),
        isFetching: false
    };
}));

const mockHashResponse = (filter) => jest.spyOn(searchHelper, 'restoreUrlHash').mockReturnValue({
    promise: Promise.resolve({ data: { filter } }),
    cancel: jest.fn()
});

const setup = (store) => render(
    <Provider store={store}>
        <MemoryRouter initialEntries={['/search']}>
            <NLSearchGovSpending isFilters />
        </MemoryRouter>
    </Provider>
);

// the widget only applies a result for a request it started itself
const submit = (container) => {
    fireEvent.change(container.querySelector('#nl-input'), { target: { value: 'awards to Acme' } });
    fireEvent.click(container.querySelector('.search-gov-spending__input-button'));
};

describe('NLSearchGovSpending', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        mockHasCachedData = false;
    });

    it('restores the filters and stores the filter search result to use as the URL hash', async () => {
        const spy = mockHashResponse(mockFilters.filter);
        const store = createStore(reducer);

        submit(setup(store).container);

        await waitFor(() => expect(store.getState().searchView.result).toEqual('nl-hash'));
        expect(spy).toHaveBeenCalledWith({ hash: 'nl-hash' });
        expect(store.getState().appliedFilters.filters.keyword).toBeDefined();
    });

    it('does not store a filter search result when no filters are selected', async () => {
        const spy = mockHashResponse({ ...mockFilters.filter, filters: {} });
        const store = createStore(reducer, {
            searchView: { ...reducer(undefined, { type: 'init' }).searchView, result: 'old-id' }
        });

        submit(setup(store).container);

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

        submit(setup(store).container);

        await waitFor(() => expect(spy).toHaveBeenCalled());
        await waitFor(() => expect(store.getState().searchView.result).toBeNull());
    });

    it('does not re-apply a cached result from an earlier search when it mounts without submitting', async () => {
        mockHasCachedData = true;
        const spy = mockHashResponse(mockFilters.filter);
        const store = createStore(reducer);

        setup(store);

        // give an (incorrect) restore a chance to run
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(spy).not.toHaveBeenCalled();
        expect(store.getState().searchView.result).toBeNull();
    });
});
