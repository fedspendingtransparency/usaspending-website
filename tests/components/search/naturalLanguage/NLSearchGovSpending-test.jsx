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

const mockNLData = `${JSON.stringify({ type: 'search_complete', result: 'nl-hash' })}\n`;

jest.mock('components/search/collapsibleSidebar/useRequestNLSearch', () => jest.fn(() => ({
    data: mockNLData,
    refetch: jest.fn(),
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

    it('restores the filters and stores the smartAssistSearchId from the hash response', async () => {
        const spy = mockHashResponse({ ...mockFilters.filter, smartAssistSearchId: 'sa-123' });
        const store = createStore(reducer);

        setup(store);

        await waitFor(() => expect(store.getState().searchView.smartAssistSearchId).toEqual('sa-123'));
        expect(spy).toHaveBeenCalledWith({ hash: 'nl-hash' });
        expect(store.getState().appliedFilters.filters.keyword).toBeDefined();
    });

    it('clears a previous smartAssistSearchId when the response has none', async () => {
        mockHashResponse(mockFilters.filter);
        const store = createStore(reducer, {
            searchView: { ...reducer(undefined, { type: 'init' }).searchView, smartAssistSearchId: 'old-id' }
        });

        setup(store);

        await waitFor(() => expect(store.getState().searchView.smartAssistSearchId).toBeNull());
    });

    it('clears a previous smartAssistSearchId when the hash response cannot be parsed', async () => {
        jest.spyOn(console, 'info').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
        const spy = mockHashResponse({ ...mockFilters.filter, version: 'not-the-current-version' });
        const store = createStore(reducer, {
            searchView: { ...reducer(undefined, { type: 'init' }).searchView, smartAssistSearchId: 'old-id' }
        });

        setup(store);

        await waitFor(() => expect(spy).toHaveBeenCalled());
        await waitFor(() => expect(store.getState().searchView.smartAssistSearchId).toBeNull());
    });
});
