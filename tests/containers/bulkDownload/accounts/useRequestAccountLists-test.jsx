/**
 * @jest-environment jsdom
 *
 * useRequestAccountLists-test.jsx
 * Tests for the account download filter list hooks.
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import {
    mockBudgetFunctions, mockBudgetSubfunctions, mockFederalAccounts
} from '../mockData';
import * as BulkDownloadHelper from '../../../../src/js/helpers/bulkDownloadHelper';
import useRequestBudgetFunctionList from '../../../../src/js/containers/bulkDownload/accounts/useRequestBudgetFunctionList';
import useRequestBudgetSubfunctionList from '../../../../src/js/containers/bulkDownload/accounts/useRequestBudgetSubfunctionList';
import useRequestFederalAccountList from '../../../../src/js/containers/bulkDownload/accounts/useRequestFederalAccountList';

jest.mock('../../../../src/js/helpers/bulkDownloadHelper');

const resolvedRequest = (data) => ({ promise: Promise.resolve({ data }), cancel: jest.fn() });
const rejectedRequest = () => ({ promise: Promise.reject(new Error('request failed')), cancel: jest.fn() });

const wrapper = ({ children }) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

beforeEach(() => {
    jest.clearAllMocks();
});

describe('useRequestBudgetFunctionList', () => {
    it('returns an empty list while loading, then the results', async () => {
        BulkDownloadHelper.requestBudgetFunctionList.mockImplementation(
            () => resolvedRequest({ results: mockBudgetFunctions })
        );

        const { result } = renderHook(() => useRequestBudgetFunctionList(), { wrapper });

        expect(result.current.data).toEqual([]);
        expect(result.current.isPlaceholderData).toBe(true);
        await waitFor(() => expect(result.current.data).toEqual(mockBudgetFunctions));
        expect(result.current.isPlaceholderData).toBe(false);
    });

    it('falls back to an empty list when the request fails', async () => {
        BulkDownloadHelper.requestBudgetFunctionList.mockImplementation(rejectedRequest);

        const { result } = renderHook(() => useRequestBudgetFunctionList(), { wrapper });

        await waitFor(() => expect(result.current.error).toBeTruthy());
        expect(result.current.data).toEqual([]);
    });
});

describe('useRequestBudgetSubfunctionList', () => {
    it('does not request anything without a budget function', () => {
        const { result } = renderHook(() => useRequestBudgetSubfunctionList(''), { wrapper });

        expect(BulkDownloadHelper.requestBudgetSubfunctionList).not.toHaveBeenCalled();
        expect(result.current.data).toEqual([]);
    });

    it('requests subfunctions for the selected budget function', async () => {
        BulkDownloadHelper.requestBudgetSubfunctionList.mockImplementation(
            () => resolvedRequest({ results: mockBudgetSubfunctions })
        );

        const { result } = renderHook(() => useRequestBudgetSubfunctionList('023'), { wrapper });

        await waitFor(() => expect(result.current.data).toEqual(mockBudgetSubfunctions));
        expect(BulkDownloadHelper.requestBudgetSubfunctionList).toHaveBeenCalledWith({ budget_function: '023' });
    });

    it('falls back to an empty list when the request fails', async () => {
        BulkDownloadHelper.requestBudgetSubfunctionList.mockImplementation(rejectedRequest);

        const { result } = renderHook(() => useRequestBudgetSubfunctionList('023'), { wrapper });

        await waitFor(() => expect(result.current.error).toBeTruthy());
        expect(result.current.data).toEqual([]);
    });
});

describe('useRequestFederalAccountList', () => {
    it('does not request anything without an agency code', () => {
        const { result } = renderHook(() => useRequestFederalAccountList(''), { wrapper });

        expect(BulkDownloadHelper.requestFederalAccountList).not.toHaveBeenCalled();
        expect(result.current.data).toEqual([]);
    });

    it('requests the first page for an agency', async () => {
        BulkDownloadHelper.requestFederalAccountList.mockImplementation(
            () => resolvedRequest({ results: mockFederalAccounts, hasNext: false })
        );

        const { result } = renderHook(() => useRequestFederalAccountList('012'), { wrapper });

        await waitFor(() => expect(result.current.data).toEqual(mockFederalAccounts));
        expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledTimes(1);
        expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledWith('012', 1);
    });

    it('keeps requesting pages while hasNext is true and concatenates the results', async () => {
        const pageTwo = [{ account_id: 99, account_title: 'Account 99' }];
        BulkDownloadHelper.requestFederalAccountList
            .mockReturnValueOnce(resolvedRequest({ results: mockFederalAccounts, hasNext: true }))
            .mockReturnValueOnce(resolvedRequest({ results: pageTwo, hasNext: false }));

        const { result } = renderHook(() => useRequestFederalAccountList('012'), { wrapper });

        await waitFor(() => expect(result.current.data).toEqual([...mockFederalAccounts, ...pageTwo]));
        expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenNthCalledWith(1, '012', 1);
        expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenNthCalledWith(2, '012', 2);
    });

    it('returns an empty list again when the agency is cleared', async () => {
        BulkDownloadHelper.requestFederalAccountList.mockImplementation(
            () => resolvedRequest({ results: mockFederalAccounts, hasNext: false })
        );

        const { result, rerender } = renderHook(({ code }) => useRequestFederalAccountList(code), {
            wrapper,
            initialProps: { code: '012' }
        });
        await waitFor(() => expect(result.current.data).toEqual(mockFederalAccounts));

        rerender({ code: '' });

        expect(result.current.data).toEqual([]);
    });

    it('falls back to an empty list when a request fails', async () => {
        BulkDownloadHelper.requestFederalAccountList.mockImplementation(rejectedRequest);

        const { result } = renderHook(() => useRequestFederalAccountList('012'), { wrapper });

        await waitFor(() => expect(result.current.error).toBeTruthy());
        expect(result.current.data).toEqual([]);
    });

    describe('when the query is cancelled', () => {
        const setup = () => {
            const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
            const clientWrapper = ({ children }) => (
                <QueryClientProvider client={client}>{children}</QueryClientProvider>
            );
            return { client, clientWrapper };
        };

        it('cancels the in-flight page request', async () => {
            const { client, clientWrapper } = setup();
            let cancel;
            BulkDownloadHelper.requestFederalAccountList.mockImplementation(() => {
                let reject;
                const promise = new Promise((_, rej) => {
                    reject = rej;
                });
                cancel = jest.fn(() => reject(new Error('canceled')));
                return { promise, cancel };
            });

            renderHook(() => useRequestFederalAccountList('012'), { wrapper: clientWrapper });
            await waitFor(() => expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledTimes(1));

            await client.cancelQueries({ queryKey: ['requestFederalAccountList', '012'] });

            expect(cancel).toHaveBeenCalledTimes(1);
        });

        it('does not request the next page', async () => {
            const { client, clientWrapper } = setup();
            let resolveFirst;
            BulkDownloadHelper.requestFederalAccountList.mockImplementation(() => ({
                promise: new Promise((resolve) => {
                    resolveFirst = resolve;
                }),
                cancel: jest.fn()
            }));

            renderHook(() => useRequestFederalAccountList('012'), { wrapper: clientWrapper });
            await waitFor(() => expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledTimes(1));

            // cancel, then let page 1 land with more pages available
            await client.cancelQueries({ queryKey: ['requestFederalAccountList', '012'] });
            resolveFirst({ data: { results: mockFederalAccounts, hasNext: true } });
            await new Promise((resolve) => {
                setTimeout(resolve, 0);
            });

            expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledTimes(1);
        });
    });
});
