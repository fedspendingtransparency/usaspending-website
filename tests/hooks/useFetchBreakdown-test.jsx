/**
 * @jest-environment jsdom
 *
 * useFetchBreakdown-test.jsx
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import useFetchBreakdown from 'hooks/useFetchBreakdown';
import { fetchBreakdown } from 'helpers/explorerHelper';
import { mockApiResponse } from '../containers/explorer/detail/mockData';

jest.mock('helpers/explorerHelper', () => ({
    fetchBreakdown: jest.fn()
}));

const createWrapper = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    // eslint-disable-next-line react/prop-types
    const Wrapper = ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return Wrapper;
};

const params = { type: 'agency', filters: { fy: '2025', period: '12' } };
const disabledParams = { type: 'agency', filters: {} };

describe('useFetchBreakdown', () => {
    beforeEach(() => {
        fetchBreakdown.mockReset();
        fetchBreakdown.mockReturnValue({ promise: Promise.resolve({ data: mockApiResponse }) });
    });

    it('does not fetch without fy and period', () => {
        renderHook(() => useFetchBreakdown(disabledParams), { wrapper: createWrapper() });
        expect(fetchBreakdown).not.toHaveBeenCalled();
    });

    it('returns the same empty-data object across renders while there is no data', () => {
        // DetailContentContainer compares fetchData by identity during render;
        // a new object each render would cause an infinite render loop
        const { result, rerender } = renderHook(
            () => useFetchBreakdown(disabledParams),
            { wrapper: createWrapper() }
        );
        const first = result.current.data;
        rerender();
        expect(result.current.data).toBe(first);
        expect(first).toEqual({ results: [] });
    });

    it('returns the API data once loaded', async () => {
        const { result } = renderHook(() => useFetchBreakdown(params), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.data).toEqual(mockApiResponse);
        expect(result.current.total).toBe(mockApiResponse.total);
        expect(fetchBreakdown).toHaveBeenCalledWith(params);
    });

    it('picks randomIndex once (0-9) and keeps it across re-renders and refetches', async () => {
        const { result, rerender } = renderHook((p) => useFetchBreakdown(p), {
            wrapper: createWrapper(),
            initialProps: params
        });
        const first = result.current.randomIndex;
        expect(first).toBeGreaterThanOrEqual(0);
        expect(first).toBeLessThan(10);

        rerender({ ...params, type: 'object_class' });
        await waitFor(() => expect(fetchBreakdown).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.randomIndex).toBe(first);
    });
});
