/**
 * @jest-environment jsdom
 */

import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import * as searchHelper from 'helpers/searchHelper';
import { mockFilters } from '../../../containers/search/mockSearchHashes';
import useFetchDataFromHash from 'components/search/collapsibleSidebar/useFetchDataFromHash';

const createWrapper = () => {
    const queryClient = new QueryClient();

    // eslint-disable-next-line react/display-name,react/prop-types
    return ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
};

const mockResponse = (filter) => jest.spyOn(searchHelper, 'restoreUrlHash')
    .mockReturnValue({ promise: Promise.resolve({ data: { filter } }), cancel: jest.fn() });

// a saved filter set that passes the store structure check in parseRemoteFilters
const filter = (extra = {}) => ({ ...mockFilters.filter, ...extra });

describe('useFetchDataFromHash', () => {
    afterEach(() => jest.restoreAllMocks());

    it('does not request anything until loadResultsView is called', () => {
        const spy = mockResponse(filter());
        renderHook(() => useFetchDataFromHash('abc'), { wrapper: createWrapper() });
        expect(spy).not.toHaveBeenCalled();
    });

    it('returns the filters from the hash response', async () => {
        const spy = mockResponse(filter());
        const { result } = renderHook(() => useFetchDataFromHash('abc'), { wrapper: createWrapper() });

        act(() => {
            result.current.loadResultsView();
        });

        await waitFor(() => expect(result.current.hashSuccess).toBe(true));
        expect(spy).toHaveBeenCalledWith({ hash: 'abc' });
        expect(Object.keys(result.current.filterResults.filters).length).toBeGreaterThan(0);
    });

    it.each([
        ['returns the smartAssistSearchId from the hash response', { smartAssistSearchId: '502' }, '502'],
        ['leaves smartAssistSearchId undefined when the response has none', {}, undefined]
    ])('%s', async (_, extra, expected) => {
        mockResponse(filter(extra));
        const { result } = renderHook(() => useFetchDataFromHash('abc'), { wrapper: createWrapper() });

        act(() => {
            result.current.loadResultsView();
        });

        await waitFor(() => expect(result.current.hashSuccess).toBe(true));
        expect(result.current.filterResults.smartAssistSearchId).toBe(expected);
    });

    it('returns empty filters instead of throwing when the hash cannot be parsed', async () => {
        jest.spyOn(console, 'info').mockImplementation(() => {});
        mockResponse(filter({ version: 'not-the-current-version' }));
        const { result } = renderHook(() => useFetchDataFromHash('abc'), { wrapper: createWrapper() });

        act(() => {
            result.current.loadResultsView();
        });

        await waitFor(() => expect(result.current.hashSuccess).toBe(true));
        expect(result.current.hashError).toBeNull();
        expect(result.current.filterResults.filters).toEqual({});
    });
});
