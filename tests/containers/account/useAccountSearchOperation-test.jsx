/**
 * @jest-environment jsdom
 */

import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { createStore, combineReducers } from 'redux';

import { fetchTasCategoryTotals } from 'apis/account';
import {
    updateTimePeriod,
    toggleObjectClass,
    toggleProgramActivity,
    setAvailableProgramActivities
} from 'redux/actions/account/accountFilterActions';
import { _translateFrontendIDToPrimaryKeys } from 'models/v1/account/queries/queryBuilders/_programActivityTranslator';
import accountReducer from 'redux/reducers/account/accountReducer';
import useAccountSearchOperation from 'containers/account/visualizations/useAccountSearchOperation';

jest.mock('apis/account', () => ({
    fetchTasCategoryTotals: jest.fn()
}));

// the real translator depends on a module-level exchange populated by the filter container
jest.mock('models/v1/account/queries/queryBuilders/_programActivityTranslator', () => ({
    _translateFrontendIDToPrimaryKeys: jest.fn()
}));
const translate = _translateFrontendIDToPrimaryKeys;

const response = {
    data: {
        results: [{ program_activity__program_activity_name: 'Activity A', aggregate: '100' }],
        page_metadata: { has_next_page: false, has_previous_page: false }
    }
};

const FY_FIELD = 'submission__reporting_fiscal_year';

const setup = () => {
    const store = createStore(combineReducers({ account: accountReducer }));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const wrapper = ({ children }) => (
        <Provider store={store}>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </Provider>
    );

    const hook = renderHook(
        () => useAccountSearchOperation('program_activity__program_activity_name', 123, 1, 'programActivity'),
        { wrapper }
    );

    return { store, ...hook };
};

const setTime = (store, time) => act(() => {
    store.dispatch(updateTimePeriod({
        dateType: 'fy',
        startDate: null,
        endDate: null,
        fy: [],
        ...time
    }));
});

const lastFilters = () => {
    const { calls } = fetchTasCategoryTotals.mock;
    return calls[calls.length - 1][0].filters;
};

describe('useAccountSearchOperation', () => {
    beforeEach(() => {
        translate.mockImplementation((values) => values.map((v) => `api-${v}`));
        fetchTasCategoryTotals.mockReturnValue({ promise: Promise.resolve(response), cancel: jest.fn() });
    });
    afterEach(() => jest.clearAllMocks());

    it('sends the selected fiscal years as a filter in the request', async () => {
        const { store, result } = setup();
        setTime(store, { fy: [2022, 2023] });
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(lastFilters()).toContainEqual({ field: FY_FIELD, operation: 'in', value: [2022, 2023] });
    });

    it('still filters by the federal account', async () => {
        const { result } = setup();
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(lastFilters()).toContainEqual({
            field: 'treasury_account__federal_account',
            operation: 'equals',
            value: 123
        });
    });

    it('sends no time filter when nothing is selected', async () => {
        const { result } = setup();
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(lastFilters().some((f) => f.field === FY_FIELD)).toBe(false);
    });

    it('refetches with the new fiscal year when the filter changes', async () => {
        const { store, result } = setup();
        setTime(store, { fy: [2022] });
        await waitFor(() => expect(lastFilters()).toContainEqual({ field: FY_FIELD, operation: 'in', value: [2022] }));

        setTime(store, { fy: [2023] });
        await waitFor(() => expect(lastFilters()).toContainEqual({ field: FY_FIELD, operation: 'in', value: [2023] }));
        await waitFor(() => expect(result.current.loading).toBe(false));
    });

    it('sends a date range filter when the time period is a custom range', async () => {
        const { store, result } = setup();
        setTime(store, { dateType: 'dr', startDate: '2022-01-01', endDate: '2022-06-30' });
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(lastFilters()).toContainEqual({
            field: ['reporting_period_start', 'reporting_period_end'],
            operation: 'range_intersect',
            value: ['2022-01-01', '2022-06-30']
        });
        expect(lastFilters().some((f) => f.field === FY_FIELD)).toBe(false);
    });

    it('sends the selected object classes', async () => {
        const { store, result } = setup();
        act(() => store.dispatch(toggleObjectClass('25')));
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(lastFilters()).toContainEqual({
            field: 'object_class__object_class',
            operation: 'in',
            value: ['25']
        });
    });

    it('sends the selected program activities', async () => {
        const { store, result } = setup();
        act(() => store.dispatch(toggleProgramActivity('pa1')));
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(lastFilters()).toContainEqual({
            field: 'program_activity__id',
            operation: 'in',
            value: ['api-pa1']
        });
    });

    it('does not request totals while a custom date range is incomplete', async () => {
        const { store, result } = setup();
        await waitFor(() => expect(result.current.loading).toBe(false));
        const callsBefore = fetchTasCategoryTotals.mock.calls.length;

        setTime(store, { dateType: 'dr', startDate: '2022-01-01', endDate: null });
        await act(async () => {
            await Promise.resolve();
        });

        expect(fetchTasCategoryTotals.mock.calls.length).toBe(callsBefore);
    });

    it('reports an incomplete date range only while a custom range is missing a date', async () => {
        const { store, result } = setup();
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.incompleteDateRange).toBe(false);

        setTime(store, { dateType: 'dr', startDate: '2022-01-01', endDate: null });
        await waitFor(() => expect(result.current.incompleteDateRange).toBe(true));

        setTime(store, { dateType: 'dr', startDate: '2022-01-01', endDate: '2022-06-30' });
        await waitFor(() => expect(result.current.incompleteDateRange).toBe(false));
    });

    it('re-translates program activity ids when the available options change', async () => {
        const { store, result } = setup();
        act(() => store.dispatch(toggleProgramActivity('pa1')));
        await waitFor(() => expect(result.current.loading).toBe(false));
        const callsBefore = fetchTasCategoryTotals.mock.calls.length;

        translate.mockImplementation((values) => values.map((v) => `new-${v}`));
        act(() => store.dispatch(setAvailableProgramActivities([{ id: 'pa1' }])));

        await waitFor(() => expect(fetchTasCategoryTotals.mock.calls.length).toBeGreaterThan(callsBefore));
        expect(lastFilters()).toContainEqual({
            field: 'program_activity__id',
            operation: 'in',
            value: ['new-pa1']
        });
    });

    it('does not rebuild the filters on a re-render when nothing relevant changed', async () => {
        const { store, result, rerender } = setup();
        act(() => store.dispatch(toggleProgramActivity('pa1')));
        await waitFor(() => expect(result.current.loading).toBe(false));
        const translateCalls = translate.mock.calls.length;

        rerender();
        rerender();

        expect(translate.mock.calls.length).toBe(translateCalls);
    });

    it('parses the response into chart series', async () => {
        const { result } = setup();
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(result.current.data.labelSeries).toEqual(['Activity A']);
        expect(result.current.data.dataSeries).toEqual([100]);
    });
});
