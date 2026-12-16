/**
 * AccountDataContainer.jsx
 * Created by Lizzie Salita 4/23/18
 */

import React from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';

import AccountDataContent from 'components/bulkDownload/accounts/AccountDataContent';
import useRequestAgenciesList from '../../../hooks/useRequestAgenciesList';
import { clearDownloadFilters, updateDownloadFilter } from 'redux/actions/bulkDownload/bulkDownloadActions';

const propTypes = { clickedDownload: PropTypes.func };

const AccountDataContainer = ({ clickedDownload }) => {
    const dispatch = useDispatch();
    const accounts = useSelector((state) => state.bulkDownload.accounts);

    const { data } = useRequestAgenciesList('account_agencies', 0);

    const agencies = {
        cfoAgencies: data.agencies.cfo_agencies,
        otherAgencies: data.agencies.other_agencies
    };

    const updateFilter = (name, value) => dispatch(updateDownloadFilter({
        dataType: 'accounts',
        name,
        value
    }));

    const clearAccountFilters = () => dispatch(clearDownloadFilters('accounts'));

    return (
        <AccountDataContent
            accounts={accounts}
            updateFilter={updateFilter}
            clearAccountFilters={clearAccountFilters}
            agencies={agencies}
            clickedDownload={clickedDownload} />
    );
};

AccountDataContainer.propTypes = propTypes;

export default AccountDataContainer;
