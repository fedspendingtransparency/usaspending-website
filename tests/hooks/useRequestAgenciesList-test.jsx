/**
 * @jest-environment jsdom
 *
 * useRequestAgenciesList-test.jsx
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { mockAgencies } from '../containers/bulkDownload/mockData';
import * as BulkDownloadHelper from '../../src/js/helpers/bulkDownloadHelper';
import useRequestAgenciesList from '../../src/js/hooks/useRequestAgenciesList';

jest.mock('../../src/js/helpers/bulkDownloadHelper');

let client;
const wrapper = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const emptyAgencies = { cfoAgencies: [], otherAgencies: [] };

const mockResponse = (agencies) => BulkDownloadHelper.requestAgenciesList.mockReturnValue({
    promise: Promise.resolve({ data: { agencies } }),
    cancel: jest.fn()
});

beforeEach(() => {
    jest.clearAllMocks();
    // one client per test, shared across rerenders so the cache survives them
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

describe('useRequestAgenciesList', () => {
    it('returns empty camelCase lists while loading', () => {
        BulkDownloadHelper.requestAgenciesList.mockReturnValue({ promise: new Promise(() => {}), cancel: jest.fn() });

        const { result } = renderHook(() => useRequestAgenciesList('account_agencies', 0), { wrapper });

        expect(result.current.data).toEqual(emptyAgencies);
        expect(result.current.isPlaceholderData).toBe(true);
    });

    it('requests the given type and agency and maps the response to camelCase', async () => {
        mockResponse(mockAgencies);

        const { result } = renderHook(() => useRequestAgenciesList('account_agencies', 0), { wrapper });

        await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
        expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenCalledWith({ type: 'account_agencies', agency: 0 });
        expect(result.current.data).toEqual({
            cfoAgencies: mockAgencies.cfo_agencies,
            otherAgencies: mockAgencies.other_agencies
        });
    });

    it('defaults missing lists to empty arrays', async () => {
        mockResponse({ cfo_agencies: mockAgencies.cfo_agencies });

        const { result } = renderHook(() => useRequestAgenciesList('award_agencies'), { wrapper });

        await waitFor(() => expect(result.current.data.cfoAgencies).toEqual(mockAgencies.cfo_agencies));
        expect(result.current.data.otherAgencies).toEqual([]);
    });

    it('defaults to empty lists when the response has no agencies', async () => {
        BulkDownloadHelper.requestAgenciesList.mockReturnValue({
            promise: Promise.resolve({ data: {} }),
            cancel: jest.fn()
        });

        const { result } = renderHook(() => useRequestAgenciesList('account_agencies', 0), { wrapper });

        await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
        expect(result.current.data).toEqual(emptyAgencies);
    });

    it('refetches when the type or agency changes', async () => {
        mockResponse(mockAgencies);

        const { result, rerender } = renderHook(
            ({ type, agency }) => useRequestAgenciesList(type, agency),
            { wrapper, initialProps: { type: 'account_agencies', agency: 0 } }
        );
        await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

        rerender({ type: 'award_agencies', agency: 0 });
        await waitFor(() => expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenCalledTimes(2));
        expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenLastCalledWith({ type: 'award_agencies', agency: 0 });

        rerender({ type: 'award_agencies', agency: 5 });
        await waitFor(() => expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenCalledTimes(3));
        expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenLastCalledWith({ type: 'award_agencies', agency: 5 });
    });

    it('serves a second mount from the cache immediately', async () => {
        mockResponse(mockAgencies);

        const first = renderHook(() => useRequestAgenciesList('account_agencies', 0), { wrapper });
        await waitFor(() => expect(first.result.current.isPlaceholderData).toBe(false));

        const second = renderHook(() => useRequestAgenciesList('account_agencies', 0), { wrapper });

        expect(second.result.current.isPlaceholderData).toBe(false);
        expect(second.result.current.data.cfoAgencies).toEqual(mockAgencies.cfo_agencies);
    });

    it('falls back to empty lists when the request fails', async () => {
        BulkDownloadHelper.requestAgenciesList.mockImplementation(() => ({
            promise: Promise.reject(new Error('request failed')),
            cancel: jest.fn()
        }));

        const { result } = renderHook(() => useRequestAgenciesList('account_agencies', 0), { wrapper });

        await waitFor(() => expect(result.current.error).toBeTruthy());
        expect(result.current.data).toEqual(emptyAgencies);
    });

    it('keeps the same data reference across rerenders', async () => {
        mockResponse(mockAgencies);

        const { result, rerender } = renderHook(() => useRequestAgenciesList('account_agencies', 0), { wrapper });
        await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
        const first = result.current.data;

        rerender();

        expect(result.current.data).toBe(first);
    });
});
