/**
 * @jest-environment jsdom
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { Set } from 'immutable';

import { fetchTasCategoryTotals } from 'apis/account';
import useAccountSearchOperation from 'containers/account/visualizations/useAccountSearchOperation';

jest.mock('apis/account', () => ({
    fetchTasCategoryTotals: jest.fn()
}));

const response = {
    data: {
        results: [{ program_activity__program_activity_name: 'Activity A', aggregate: '100' }],
        page_metadata: { has_next_page: false, has_previous_page: false }
    }
};

const createWrapper = (fy) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const state = { account: { filters: { fy: new Set(fy) } } };
    const store = {
        getState: () => state,
        subscribe: () => () => {},
        dispatch: jest.fn()
    };

    // eslint-disable-next-line react/display-name,react/prop-types
    return ({ children }) => (
        <Provider store={store}>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </Provider>
    );
};

const render = (fy) => renderHook(
    () => useAccountSearchOperation('program_activity__program_activity_name', 123, 1, 'programActivity'),
    { wrapper: createWrapper(fy) }
);

describe('useAccountSearchOperation', () => {
    beforeEach(() => {
        fetchTasCategoryTotals.mockReturnValue({ promise: Promise.resolve(response), cancel: jest.fn() });
    });
    afterEach(() => jest.clearAllMocks());

    it('sends the selected fiscal years as a filter in the request', async () => {
        const { result } = render([2022, 2023]);
        await waitFor(() => expect(result.current.loading).toBe(false));

        const { filters } = fetchTasCategoryTotals.mock.calls[0][0];
        expect(filters).toContainEqual({
            field: 'submission__reporting_fiscal_year',
            operation: 'in',
            value: [2022, 2023]
        });
    });

    it('still filters by the federal account', async () => {
        const { result } = render([2022]);
        await waitFor(() => expect(result.current.loading).toBe(false));

        const { filters } = fetchTasCategoryTotals.mock.calls[0][0];
        expect(filters).toContainEqual({
            field: 'treasury_account__federal_account',
            operation: 'equals',
            value: 123
        });
    });

    it('sends no fiscal year filter when none is selected', async () => {
        const { result } = render([]);
        await waitFor(() => expect(result.current.loading).toBe(false));

        const { filters } = fetchTasCategoryTotals.mock.calls[0][0];
        expect(filters.some((f) => f.field === 'submission__reporting_fiscal_year')).toBe(false);
    });

    it('parses the response into chart series', async () => {
        const { result } = render([2022]);
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(result.current.data.labelSeries).toEqual(['Activity A']);
        expect(result.current.data.dataSeries).toEqual([100]);
    });
});
