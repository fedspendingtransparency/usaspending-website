/**
 * AccountDataContainer.jsx
 * Created by Lizzie Salita 4/23/18
 */

import React, { useCallback } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';

import AccountDataContent from 'components/bulkDownload/accounts/AccountDataContent';
import {
    clearAccountFilter,
    clearDownloadFilters,
    selectAccountFilter,
    updateDownloadFilter
} from 'redux/actions/bulkDownload/bulkDownloadActions';

const propTypes = { clickedDownload: PropTypes.func };

const AccountDataContainer = ({ clickedDownload }) => {
    const dispatch = useDispatch();
    const accounts = useSelector((state) => state.bulkDownload.accounts);

    const updateFilter = useCallback((name, value) => dispatch(updateDownloadFilter({
        dataType: 'accounts',
        name,
        value
    })), [dispatch]);

    const selectFilter = useCallback(
        (name, value) => dispatch(selectAccountFilter(name, value)),
        [dispatch]
    );

    const clearFilter = useCallback(
        (name) => dispatch(clearAccountFilter(name)),
        [dispatch]
    );

    const clearAccountFilters = useCallback(
        () => dispatch(clearDownloadFilters('accounts')),
        [dispatch]
    );

    return (
        <AccountDataContent
            accounts={accounts}
            updateFilter={updateFilter}
            selectFilter={selectFilter}
            clearFilter={clearFilter}
            clearAccountFilters={clearAccountFilters}
            clickedDownload={clickedDownload} />
    );
};

AccountDataContainer.propTypes = propTypes;

export default AccountDataContainer;
