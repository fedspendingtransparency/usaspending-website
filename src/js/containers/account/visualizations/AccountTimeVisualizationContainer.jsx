/**
 * AccountTimeVisualizationContainer.jsx
 * Created by Kevin Li 3/20/17
 */

import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import AccountTimeVisualizationSection from
    'components/account/visualizations/time/AccountTimeVisualizationSection';
import useFetchQuarters from './useFetchAccountTimeVisualization';

const AccountTimeVisualizationContainer = () => {
    const reduxFilters = useSelector((state) => state.account.filters);
    const accountId = useSelector((state) => state.account.account.id);
    const programActivityIdMap = useSelector((state) => state.account.filterOptions.programActivityIdMap);
    const [visualizationPeriod, setVisualizationPeriod] = useState('quarter');

    const hasFilteredObligated =
        reduxFilters.objectClass.count() > 0 ||
        reduxFilters.programActivity.count() > 0;

    const changePeriod = (period) => {
        if (visualizationPeriod !== period) {
            setVisualizationPeriod(period);
        }
    };

    const { result: data, loading } = useFetchQuarters(
        accountId,
        reduxFilters,
        visualizationPeriod,
        hasFilteredObligated,
        programActivityIdMap
    );

    return (
        <AccountTimeVisualizationSection
            data={data}
            loading={loading}
            visualizationPeriod={visualizationPeriod}
            changePeriod={changePeriod}
            hasFilteredObligated={hasFilteredObligated} />
    );
};

export default AccountTimeVisualizationContainer;
