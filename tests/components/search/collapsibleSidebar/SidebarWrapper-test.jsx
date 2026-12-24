/**
 * @jest-environment jsdom
 */

import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { render, waitFor } from '@testing-library/react';

import reducer from 'redux/reducers/index';
import * as searchHelper from 'helpers/searchHelper';
import SidebarWrapper from 'components/search/collapsibleSidebar/SidebarWrapper';
import useRequestNLSearch from 'components/search/collapsibleSidebar/useRequestNLSearch';
import useIsMobile from 'hooks/useIsMobile';
import { mockFilters } from '../../../containers/search/mockSearchHashes';

jest.mock('components/search/collapsibleSidebar/SidebarContent', () => jest.fn(() => null));
jest.mock('components/search/collapsibleSidebar/MobileSidebarContent', () => jest.fn(() => null));
jest.mock('components/search/collapsibleSidebar/NLSidebarButtons', () => jest.fn(() => null));
jest.mock('components/search/collapsibleSidebar/NLSidebarContent', () => jest.fn(() => null));
jest.mock('components/sharedComponents/AboutTheDataLink', () => jest.fn(() => null));
jest.mock('components/search/collapsibleSidebar/useFilterChangeAnalytics', () => jest.fn());
jest.mock('hooks/useIsMobile', () => jest.fn(() => ({ isMedium: false })));

const mockParsedData = [{ type: 'search_complete', result: 'nl-hash' }];

jest.mock('components/search/collapsibleSidebar/useRequestNLSearch', () => jest.fn(() => ({
    parsedData: mockParsedData,
    fetchNLSearch: jest.fn(),
    cancelQuery: jest.fn(),
    clearNLCache: jest.fn(),
    isFetching: false,
    isSuccess: true,
    fetchingError: null
})));

const mockHashResponse = (filter) => jest.spyOn(searchHelper, 'restoreUrlHash').mockReturnValue({
    promise: Promise.resolve({ data: { filter } }),
    cancel: jest.fn()
});

// SidebarWrapper reads router state (a query handed off from the homepage hero)
const setup = (store, routerState) => render(
    <MemoryRouter initialEntries={[{ pathname: '/search', state: routerState }]}>
        <QueryClientProvider client={new QueryClient()}>
            <Provider store={store}>
                <SidebarWrapper
                    showMobileFilters={false}
                    setShowMobileFilters={jest.fn()}
                    mobileSidebarContent="filters"
                    sidebarIsOpen
                    setSidebarIsOpen={jest.fn()} />
            </Provider>
        </QueryClientProvider>
    </MemoryRouter>
);

describe('SidebarWrapper', () => {
    afterEach(() => jest.restoreAllMocks());

    it('restores the filters and stores the filter search result to use as the URL hash', async () => {
        const spy = mockHashResponse(mockFilters.filter);
        const store = createStore(reducer);

        setup(store);

        await waitFor(() => expect(store.getState().searchView.result).toEqual('nl-hash'));
        expect(spy).toHaveBeenCalledWith({ hash: 'nl-hash' });
        expect(store.getState().appliedFilters.filters.keyword).toBeDefined();
    });

    it.each([
        ['sets isSearchActive when the hash response has a smartAssistSearchId', { smartAssistSearchId: '502' }, true],
        ['leaves isSearchActive off when the hash response has no smartAssistSearchId', {}, false]
    ])('%s', async (_, extra, expected) => {
        mockHashResponse({ ...mockFilters.filter, ...extra });
        const store = createStore(reducer);

        setup(store);

        await waitFor(() => expect(store.getState().searchView.result).toEqual('nl-hash'));
        expect(store.getState().sidebar.isSearchActive).toBe(expected);
    });

    it('does not set isSearchActive when the hash has a smartAssistSearchId but no restorable filters', async () => {
        const spy = mockHashResponse({ smartAssistSearchId: '502' });
        const store = createStore(reducer);

        setup(store);

        await waitFor(() => expect(spy).toHaveBeenCalled());
        await waitFor(() => expect(store.getState().sidebar.isNLSearchComplete).toBe(true));
        expect(store.getState().sidebar.isSearchActive).toBe(false);
    });

    it('restores the filters as the last dispatched action', async () => {
        mockHashResponse({ ...mockFilters.filter, smartAssistSearchId: '502' });
        const actions = [];
        const store = createStore((state, action) => {
            actions.push(action.type);
            return reducer(state, action);
        });

        setup(store);

        await waitFor(() => expect(store.getState().sidebar.isSearchActive).toBe(true));
        expect(actions[actions.length - 1]).toEqual('RESTORE_HASHED_FILTERS');
    });

    it('runs the query passed from the homepage hero once on mount', async () => {
        const fetchNLSearch = jest.fn();
        useRequestNLSearch.mockReturnValue({
            parsedData: undefined,
            fetchNLSearch,
            cancelQuery: jest.fn(),
            clearNLCache: jest.fn(),
            isFetching: false,
            isSuccess: false,
            fetchingError: null
        });

        setup(createStore(reducer), { nlQuery: 'show awards to Acme' });

        await waitFor(() => expect(fetchNLSearch).toHaveBeenCalledTimes(1));
        expect(fetchNLSearch).toHaveBeenCalledWith('show awards to Acme', { append: false });
    });

    it('does not run a search when there is no hero query', () => {
        const fetchNLSearch = jest.fn();
        useRequestNLSearch.mockReturnValue({
            parsedData: undefined,
            fetchNLSearch,
            cancelQuery: jest.fn(),
            clearNLCache: jest.fn(),
            isFetching: false,
            isSuccess: false,
            fetchingError: null
        });

        setup(createStore(reducer));

        expect(fetchNLSearch).not.toHaveBeenCalled();
    });
});

describe('SidebarWrapper hero hand-off status', () => {
    it('leaves the search in progress (not complete) after starting the hero query', async () => {
        useRequestNLSearch.mockReturnValue({
            parsedData: undefined,
            fetchNLSearch: jest.fn(),
            cancelQuery: jest.fn(),
            clearNLCache: jest.fn(),
            isFetching: false,
            isSuccess: false,
            fetchingError: null
        });
        const store = createStore(reducer);

        setup(store, { nlQuery: 'show awards to Acme' });

        await waitFor(() => expect(useRequestNLSearch).toHaveBeenCalled());
        expect(store.getState().sidebar.isNLSearchComplete).toBe(false);
    });
});

describe('SidebarWrapper container when the mobile panel was left open', () => {
    const renderContainer = ({ isMedium, sidebarIsOpen }) => {
        useIsMobile.mockReturnValue({ isMedium });
        render(
            <MemoryRouter initialEntries={['/search']}>
                <QueryClientProvider client={new QueryClient()}>
                    <Provider store={createStore(reducer)}>
                        <SidebarWrapper
                            showMobileFilters
                            setShowMobileFilters={jest.fn()}
                            mobileSidebarContent="filters"
                            sidebarIsOpen={sidebarIsOpen}
                            setSidebarIsOpen={jest.fn()} />
                    </Provider>
                </QueryClientProvider>
            </MemoryRouter>
        );
        return document.querySelector('.search-collapsible-sidebar-container');
    };

    afterEach(() => useIsMobile.mockReturnValue({ isMedium: false }));

    it('is the full-width mobile panel while the window is mobile-sized', () => {
        const container = renderContainer({ isMedium: true, sidebarIsOpen: false });
        expect(container).toHaveClass('opened', 'mobile');
    });

    it('does not keep the mobile classes, or the empty 352px column, after the window grows to desktop', () => {
        const container = renderContainer({ isMedium: false, sidebarIsOpen: false });
        expect(container).not.toHaveClass('opened');
        expect(container).not.toHaveClass('mobile');
    });

    it('is the normal open desktop sidebar after the window grows, when the desktop sidebar is open', () => {
        const container = renderContainer({ isMedium: false, sidebarIsOpen: true });
        expect(container).toHaveClass('opened');
        expect(container).not.toHaveClass('mobile');
    });
});
