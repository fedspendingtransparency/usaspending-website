/**
 * @jest-environment jsdom
 */

import React from 'react';
import { OrderedSet } from 'immutable';
import { fireEvent, renderWithoutRouter, screen } from '@test-utils';

import { initialState } from 'redux/reducers/account/accountReducer';
import AccountTimeVisualizationContainer from 'containers/account/visualizations/AccountTimeVisualizationContainer';
import useFetchQuarters from 'containers/account/visualizations/useFetchAccountTimeVisualization';

jest.mock('containers/account/visualizations/useFetchAccountTimeVisualization', () => jest.fn());

// Stub the presentational section so these tests only cover the container's wiring
jest.mock('components/account/visualizations/time/AccountTimeVisualizationSection', () => {
    // eslint-disable-next-line react/display-name, react/prop-types
    return ({ data, loading, visualizationPeriod, changePeriod, hasFilteredObligated }) => (
        <div>
            {/* eslint-disable-next-line react/prop-types */}
            <div data-testid="data">{data.name}</div>
            <div data-testid="loading">{String(loading)}</div>
            <div data-testid="period">{visualizationPeriod}</div>
            <div data-testid="filtered">{String(hasFilteredObligated)}</div>
            <button type="button" onClick={() => changePeriod('sum')}>sum</button>
            <button type="button" onClick={() => changePeriod('quarter')}>quarter</button>
        </div>
    );
});

const buildState = (filterOverrides = {}, accountOverrides = {}) => ({
    account: {
        ...initialState,
        filters: { ...initialState.filters, ...filterOverrides },
        account: { ...initialState.account, id: 123, ...accountOverrides }
    }
});

describe('AccountTimeVisualizationContainer', () => {
    beforeEach(() => {
        useFetchQuarters.mockReset();
        useFetchQuarters.mockReturnValue({ result: { name: 'mock-data' }, loading: false, error: false });
    });

    it('passes the account id, filters, default period, and unfiltered flag to the fetch hook', () => {
        const initial = buildState();
        renderWithoutRouter(<AccountTimeVisualizationContainer />, { initialState: initial });

        expect(useFetchQuarters).toHaveBeenCalledWith(123, initial.account.filters, 'quarter', false, {});
    });

    it('passes the hook result to the section', () => {
        useFetchQuarters.mockReturnValue({ result: { name: 'chart-data' }, loading: true, error: false });
        renderWithoutRouter(<AccountTimeVisualizationContainer />, { initialState: buildState() });

        expect(screen.getByTestId('data')).toHaveTextContent('chart-data');
        expect(screen.getByTestId('loading')).toHaveTextContent('true');
        expect(screen.getByTestId('period')).toHaveTextContent('quarter');
    });

    it('sets hasFilteredObligated to false when no object class or program activity is selected', () => {
        renderWithoutRouter(<AccountTimeVisualizationContainer />, { initialState: buildState() });

        expect(screen.getByTestId('filtered')).toHaveTextContent('false');
    });

    it('sets hasFilteredObligated to true when an object class is selected', () => {
        renderWithoutRouter(<AccountTimeVisualizationContainer />, {
            initialState: buildState({ objectClass: new OrderedSet(['10']) })
        });

        expect(screen.getByTestId('filtered')).toHaveTextContent('true');
        expect(useFetchQuarters).toHaveBeenLastCalledWith(123, expect.anything(), 'quarter', true, {});
    });

    it('sets hasFilteredObligated to true when a program activity is selected', () => {
        renderWithoutRouter(<AccountTimeVisualizationContainer />, {
            initialState: buildState({ programActivity: new OrderedSet(['0001']) })
        });

        expect(screen.getByTestId('filtered')).toHaveTextContent('true');
    });

    it('updates the visualization period and refetches with it when changePeriod is called', () => {
        renderWithoutRouter(<AccountTimeVisualizationContainer />, { initialState: buildState() });

        fireEvent.click(screen.getByRole('button', { name: 'sum' }));

        expect(screen.getByTestId('period')).toHaveTextContent('sum');
        expect(useFetchQuarters).toHaveBeenLastCalledWith(123, expect.anything(), 'sum', false, {});
    });

    it('switches back to the quarter period after changing to sum', () => {
        renderWithoutRouter(<AccountTimeVisualizationContainer />, { initialState: buildState() });

        fireEvent.click(screen.getByRole('button', { name: 'sum' }));
        expect(screen.getByTestId('period')).toHaveTextContent('sum');

        fireEvent.click(screen.getByRole('button', { name: 'quarter' }));
        expect(screen.getByTestId('period')).toHaveTextContent('quarter');
        expect(useFetchQuarters).toHaveBeenLastCalledWith(123, expect.anything(), 'quarter', false, {});
    });
});
