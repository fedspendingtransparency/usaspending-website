/**
 * @jest-environment jsdom
 *
 * AccountDataContainer-test.jsx
 * Created by Josue Aguilar 10/20/2023
 */

import React from 'react';
import { createStore } from 'redux';

import { render, act } from '../../../testResources/test-utils';
import reducer from '../../../../src/js/redux/reducers/index';
import AccountDataContainer from '../../../../src/js/containers/bulkDownload/accounts/AccountDataContainer';
import AccountDataContent from '../../../../src/js/components/bulkDownload/accounts/AccountDataContent';

jest.mock('../../../../src/js/components/bulkDownload/accounts/AccountDataContent', () => jest.fn(() => null));

// the props most recently passed to the (mocked) presentational component
const latestProps = () => AccountDataContent.mock.calls[AccountDataContent.mock.calls.length - 1][0];

const setup = () => {
    const store = createStore(reducer);
    const dispatch = jest.spyOn(store, 'dispatch');
    const clickedDownload = jest.fn();

    render(<AccountDataContainer clickedDownload={clickedDownload} />, { store });

    return { store, dispatch, clickedDownload };
};

beforeEach(() => {
    jest.clearAllMocks();
});

describe('AccountDataContainer', () => {
    it('passes the accounts redux state and clickedDownload to the content component', () => {
        const { store, clickedDownload } = setup();

        expect(latestProps().accounts).toBe(store.getState().bulkDownload.accounts);
        expect(latestProps().clickedDownload).toBe(clickedDownload);
    });

    it('does not fetch or pass down list data (the filters own their requests)', () => {
        setup();

        expect(latestProps()).not.toHaveProperty('agencies');
        expect(latestProps()).not.toHaveProperty('budgetFunctions');
        expect(latestProps()).not.toHaveProperty('federalAccounts');
    });

    it('updateFilter dispatches an accounts-scoped filter update', () => {
        const { store, dispatch } = setup();

        act(() => latestProps().updateFilter('agency', { id: '123', name: 'Agency 1' }));

        expect(dispatch).toHaveBeenCalledWith({
            type: 'UPDATE_DOWNLOAD_FILTER',
            dataType: 'accounts',
            name: 'agency',
            value: { id: '123', name: 'Agency 1' }
        });
        expect(store.getState().bulkDownload.accounts.agency).toEqual({ id: '123', name: 'Agency 1' });
    });

    it('clearAccountFilters resets the accounts filters', () => {
        const { store, dispatch } = setup();
        act(() => latestProps().updateFilter('agency', { id: '123', name: 'Agency 1' }));

        act(() => latestProps().clearAccountFilters());

        expect(dispatch).toHaveBeenCalledWith({ type: 'CLEAR_DOWNLOAD_FILTERS', dataType: 'accounts' });
        expect(store.getState().bulkDownload.accounts.agency).toEqual({ id: '', name: 'Select an Agency' });
    });
});
