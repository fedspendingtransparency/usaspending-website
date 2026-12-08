/**
 * @jest-environment jsdom
 *
 * WithLatestFy-test.js
 * Created by Max Kendall 02/5/2021
* */

/*
* NOTE: We don't need to test the HOC because it just uses the hook.
* SOURCE/REFERENCE for testing custom hooks: https://kentcdodds.com/blog/how-to-test-custom-react-hooks
*/
import React from 'react';
import { List } from 'immutable';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router';
import { renderHook } from '@testing-library/react';

import { waitFor } from 'test-utils';

import reducer from 'redux/reducers/index';
import * as helper from 'apis/account';
import * as actions from 'redux/actions/account/accountActions';
import * as hooks from 'containers/account/WithLatestFy';
import { getLatestPeriod } from 'helpers/accountHelper';
import { mockSubmissions } from '../../mockData/helpers/aboutTheDataHelper';

let mockFetch;
let store;

// real store + query client so the hook is exercised as it runs in the app
const createWrapper = (initialUrl = '/') => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    // eslint-disable-next-line react/prop-types,react/display-name
    return ({ children }) => (
        <QueryClientProvider client={queryClient}>
            <Provider store={store}>
                <MemoryRouter initialEntries={[initialUrl]}>
                    {children}
                </MemoryRouter>
            </Provider>
        </QueryClientProvider>
    );
};

const mockResolvedFetch = () => jest.spyOn(helper, 'fetchAllSubmissionDates').mockReturnValue({
    promise: Promise.resolve({ data: { available_periods: mockSubmissions } }),
    cancel: jest.fn()
});

beforeEach(() => {
    store = createStore(reducer);
    mockFetch = mockResolvedFetch();
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('useLatestAccountData', () => {
    test('fetches periods when the store is empty and syncs them into the store', async () => {
        const { result } = renderHook(() => hooks.useLatestAccountData(), { wrapper: createWrapper() });

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(result.current[3]).toBe(true);

        await waitFor(() => {
            expect(store.getState().account.submissionPeriods.toJS()).toEqual(mockSubmissions);
        });
        await waitFor(() => expect(result.current[3]).toBe(false));
        expect(result.current[4]).toEqual('');
    });

    test('derives latest period and moment from the store once populated', async () => {
        const expected = getLatestPeriod(mockSubmissions);
        const { result } = renderHook(() => hooks.useLatestAccountData(), { wrapper: createWrapper() });

        // empty fallback before data arrives
        expect(result.current[2].year).toBeNull();

        await waitFor(() => expect(result.current[2].year).toEqual(expected.year));
        const [latestMoment, submissionPeriods, latestPeriod] = result.current;
        expect(latestPeriod.period).toEqual(expected.period);
        expect(latestMoment.valueOf()).toEqual(expected.asOfDate.valueOf());
        expect(submissionPeriods.size).toEqual(mockSubmissions.length);
    });

    test('does not fetch when the store is populated, and still returns real latest values', () => {
        store.dispatch(actions.setSubmissionPeriods(mockSubmissions));
        const expected = getLatestPeriod(mockSubmissions);

        const { result } = renderHook(() => hooks.useLatestAccountData(), { wrapper: createWrapper() });

        expect(mockFetch).not.toHaveBeenCalled();
        expect(result.current[1]).toEqual(new List(mockSubmissions));
        expect(result.current[2].year).toEqual(expected.year);
        expect(result.current[2].period).toEqual(expected.period);
        expect(result.current[0].valueOf()).toEqual(expected.asOfDate.valueOf());
        expect(result.current[3]).toBe(false);
    });

    test('latest moment is null until periods are available', async () => {
        const { result } = renderHook(() => hooks.useLatestAccountData(), { wrapper: createWrapper() });

        expect(result.current[0]).toBeNull();
        await waitFor(() => expect(result.current[0]).not.toBeNull());
    });

    test('never reports loaded while the store is still empty', async () => {
        const renders = [];
        renderHook(() => {
            const value = hooks.useLatestAccountData();
            renders.push({ isLoading: value[3], size: value[1].size, error: value[4] });
            return value;
        }, { wrapper: createWrapper() });

        await waitFor(() => expect(store.getState().account.submissionPeriods.size).toBeGreaterThan(0));
        expect(renders.filter((r) => !r.isLoading && !r.size && !r.error)).toHaveLength(0);
    });

    test('cancels the in-flight request on unmount', async () => {
        const cancel = jest.fn();
        jest.spyOn(helper, 'fetchAllSubmissionDates').mockReturnValue({
            promise: new Promise(() => {}),
            cancel
        });

        const { unmount } = renderHook(() => hooks.useLatestAccountData(), { wrapper: createWrapper() });
        unmount();

        await waitFor(() => expect(cancel).toHaveBeenCalled());
    });

    test('dispatches the fetched periods exactly once', async () => {
        const actionSpy = jest.spyOn(actions, 'setSubmissionPeriods');

        renderHook(() => hooks.useLatestAccountData(), { wrapper: createWrapper() });
        await waitFor(() => expect(store.getState().account.submissionPeriods.size).toBeGreaterThan(0));

        expect(actionSpy).toHaveBeenCalledTimes(1);
        expect(actionSpy).toHaveBeenCalledWith(mockSubmissions);
    });

    test('shares one request between consumers mounted together', async () => {
        const Wrapper = createWrapper();
        renderHook(() => {
            hooks.useLatestAccountData();
            return hooks.useLatestAccountData();
        }, { wrapper: Wrapper });

        await waitFor(() => expect(store.getState().account.submissionPeriods.size).toBeGreaterThan(0));
        expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    test('returns the error message and leaves the store empty when the request fails', async () => {
        jest.spyOn(helper, 'fetchAllSubmissionDates').mockReturnValue({
            promise: Promise.reject(new Error('boom')),
            cancel: jest.fn()
        });

        const { result } = renderHook(() => hooks.useLatestAccountData(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current[4]).toEqual('boom'));
        expect(result.current[3]).toBe(false);
        expect(store.getState().account.submissionPeriods.size).toEqual(0);
    });
});

describe('useValidTimeBasedQueryParams', () => {
    const renderValidated = (url, ...args) => renderHook(() => ({
        validated: hooks.useValidTimeBasedQueryParams(...args),
        location: useLocation()
    }), { wrapper: createWrapper(url) });

    test('fills in the latest fy and period when the URL has none', async () => {
        const latest = getLatestPeriod(mockSubmissions);
        const { result } = renderValidated('/');

        await waitFor(() => {
            expect(result.current.location.search).toContain(`fy=${latest.year}`);
        });
        expect(result.current.location.search).toContain(`period=${latest.period}`);
    });

    test('does not change the URL before periods have loaded', () => {
        jest.spyOn(helper, 'fetchAllSubmissionDates').mockReturnValue({
            promise: new Promise(() => {}),
            cancel: jest.fn()
        });
        const { result } = renderValidated('/');

        expect(result.current.location.search).toEqual('');
    });

    test('replaces an invalid fy with the latest available fy', async () => {
        const latest = getLatestPeriod(mockSubmissions);
        const { result } = renderValidated('/?fy=1900', '1900', null, ['fy']);

        await waitFor(() => {
            expect(result.current.location.search).toEqual(`?fy=${latest.year}`);
        });
    });
});
