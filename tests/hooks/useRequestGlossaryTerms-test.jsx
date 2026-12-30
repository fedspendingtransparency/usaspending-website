/**
 * @jest-environment jsdom
 *
 * useRequestGlossaryTerms-test.jsx
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import * as GlossaryHelper from '../../src/js/helpers/glossaryHelper';
import useRequestGlossaryTerms from '../../src/js/hooks/useRequestGlossaryTerms';

jest.mock('../../src/js/helpers/glossaryHelper');

let client;
const wrapper = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const results = [
    { term: 'Appropriation', slug: 'appropriation', plain: 'Money Congress sets aside.' },
    { term: 'Award', slug: 'award', plain: 'Money the government gives out.' }
];

const mockResponse = (data) => GlossaryHelper.fetchAllTerms.mockReturnValue({
    promise: Promise.resolve({ data }),
    cancel: jest.fn()
});

beforeEach(() => {
    jest.clearAllMocks();
    // one client per test, shared across rerenders so the cache survives them
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

describe('useRequestGlossaryTerms', () => {
    it('returns an empty list while loading', () => {
        GlossaryHelper.fetchAllTerms.mockReturnValue({ promise: new Promise(() => {}), cancel: jest.fn() });

        const { result } = renderHook(() => useRequestGlossaryTerms(), { wrapper });

        expect(result.current.data).toEqual([]);
        expect(result.current.isLoading).toBe(true);
        expect(result.current.isSuccess).toBe(false);
    });

    it('returns the glossary results once loaded', async () => {
        mockResponse({ results });

        const { result } = renderHook(() => useRequestGlossaryTerms(), { wrapper });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(GlossaryHelper.fetchAllTerms).toHaveBeenCalledTimes(1);
        expect(result.current.data).toEqual(results);
        expect(result.current.isLoading).toBe(false);
        expect(result.current.error).toBeNull();
    });

    it('defaults to an empty list when the response has no results', async () => {
        mockResponse({});

        const { result } = renderHook(() => useRequestGlossaryTerms(), { wrapper });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(result.current.data).toEqual([]);
    });

    it('serves a second mount from the cache without another request', async () => {
        mockResponse({ results });

        const first = renderHook(() => useRequestGlossaryTerms(), { wrapper });
        await waitFor(() => expect(first.result.current.isSuccess).toBe(true));

        const second = renderHook(() => useRequestGlossaryTerms(), { wrapper });

        expect(second.result.current.isSuccess).toBe(true);
        expect(second.result.current.data).toEqual(results);
        expect(GlossaryHelper.fetchAllTerms).toHaveBeenCalledTimes(1);
    });

    it('shares the allGlossaryTerms cache entry with other glossary hooks', async () => {
        mockResponse({ results });

        const { result } = renderHook(() => useRequestGlossaryTerms(), { wrapper });
        await waitFor(() => expect(result.current.isSuccess).toBe(true));

        expect(client.getQueryData(['allGlossaryTerms'])).toEqual({ data: { results } });
    });

    it('falls back to an empty list when the request fails', async () => {
        GlossaryHelper.fetchAllTerms.mockImplementation(() => ({
            promise: Promise.reject(new Error('request failed')),
            cancel: jest.fn()
        }));

        const { result } = renderHook(() => useRequestGlossaryTerms(), { wrapper });

        await waitFor(() => expect(result.current.error).toBeTruthy());
        expect(result.current.data).toEqual([]);
        expect(result.current.isSuccess).toBe(false);
    });

    it('keeps the same data reference across rerenders', async () => {
        mockResponse({ results });

        const { result, rerender } = renderHook(() => useRequestGlossaryTerms(), { wrapper });
        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        const first = result.current.data;

        rerender();

        expect(result.current.data).toBe(first);
    });
});
