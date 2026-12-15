/**
 * @jest-environment jsdom
 */

import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createStore, combineReducers } from 'redux';

import { updateTimePeriod, resetTimeFilters } from 'redux/actions/account/accountFilterActions';
import accountReducer from 'redux/reducers/account/accountReducer';
import AccountRankVisualizationContainer from 'containers/account/visualizations/AccountRankVisualizationContainer';
import useAccountSearchOperation from 'containers/account/visualizations/useAccountSearchOperation';

jest.mock('containers/account/visualizations/useAccountSearchOperation', () => jest.fn());

// expose the props the container passes down so the test can drive paging
jest.mock('components/account/visualizations/rank/AccountRankVisualizationSection', () => {
    const PropTypes = require('prop-types');
    const MockSection = ({ nextPage, changeScope }) => (
        <div>
            <button onClick={nextPage}>next</button>
            <button onClick={() => changeScope('objectClass')}>scope</button>
        </div>
    );
    MockSection.propTypes = { nextPage: PropTypes.func, changeScope: PropTypes.func };
    return MockSection;
});

const hookResult = {
    data: {
        labelSeries: [],
        dataSeries: [],
        descriptions: [],
        hasNextPage: true,
        hasPreviousPage: false
    },
    error: false,
    loading: false,
    incompleteDateRange: false
};

const lastPage = () => {
    const { calls } = useAccountSearchOperation.mock;
    return calls[calls.length - 1][2];
};

const setup = () => {
    const store = createStore(combineReducers({ account: accountReducer }));
    render(
        <Provider store={store}>
            <AccountRankVisualizationContainer />
        </Provider>
    );
    return store;
};

describe('AccountRankVisualizationContainer paging', () => {
    beforeEach(() => useAccountSearchOperation.mockReturnValue(hookResult));
    afterEach(() => jest.clearAllMocks());

    it('starts on the first page and advances with next', () => {
        setup();
        expect(lastPage()).toBe(1);

        fireEvent.click(screen.getByText('next'));
        expect(lastPage()).toBe(2);
    });

    it('returns to the first page when the filters change', () => {
        const store = setup();
        fireEvent.click(screen.getByText('next'));
        fireEvent.click(screen.getByText('next'));
        expect(lastPage()).toBe(3);

        act(() => {
            store.dispatch(updateTimePeriod({
                dateType: 'fy',
                startDate: null,
                endDate: null,
                fy: [2022]
            }));
        });

        expect(lastPage()).toBe(1);
    });

    it('keeps the current page when the filters are replaced with identical content', () => {
        const store = setup();
        fireEvent.click(screen.getByText('next'));
        expect(lastPage()).toBe(2);

        // the reducer builds a new filters object, but it matches the initial filters
        act(() => {
            store.dispatch(resetTimeFilters());
        });

        expect(lastPage()).toBe(2);
    });

    it('returns to the first page when the category scope changes', () => {
        setup();
        fireEvent.click(screen.getByText('next'));
        expect(lastPage()).toBe(2);

        fireEvent.click(screen.getByText('scope'));
        expect(lastPage()).toBe(1);
    });
});
