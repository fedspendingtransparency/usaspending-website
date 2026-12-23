/**
 * AccountAwardsContainer.jsx
 * Created by Kevin Li 4/13/17
 */
import React, { useState, useMemo, useId } from 'react';
import { useSelector } from 'react-redux';
import { SectionHeader } from 'data-transparency-ui';

import { buildAccountColumns } from 'helpers/accountAwardsColumnsHelper';
import { getDefaultTab, getEffectiveSort } from 'helpers/accountAwardsTabHelper';
import { awardTableColumnTypes } from 'dataMapping/search/awardTableColumnTypes';
import { awardTypeGroups } from 'dataMapping/search/awardType';
import { defaultSort } from 'dataMapping/search/awardTableColumns';
import { tableTypes } from 'dataMapping/search/resultsView/table';

import AccountAwardSearchOperation from 'models/v1/account/queries/AccountAwardSearchOperation';
import useResultsCount from 'containers/search/resultsView/useResultsCount';
import useResultsTableSearch from 'containers/search/resultsView/useResultsTableSearch';
import ResultsTableSection from 'components/search/resultsView/table/ResultsTableSection';

const columns = buildAccountColumns();

const AccountAwardsContainer = () => {
    const account = useSelector((state) => state.account.account);
    const filters = useSelector((state) => state.account.filters);
    const programActivityIdMap = useSelector((state) => state.account.filterOptions.programActivityIdMap);
    const tableInstance = useId();
    const [requestedSort, setSort] = useState({
        field: 'Award Amount',
        direction: 'desc'
    });
    const [selectedTab, setSelectedTab] = useState(null);
    const [prevFilters, setPrevFilters] = useState(filters);
    const [page, setPage] = useState(1);
    const [resultLimit, setResultLimit] = useState(10);

    // new filters mean a new set of counts, so go back to picking the default tab
    if (filters !== prevFilters) {
        setPrevFilters(filters);
        setSelectedTab(null);
        setPage(1);
    }

    // build the account-specific API filters
    const baseFilters = useMemo(() => {
        const searchOperation = new AccountAwardSearchOperation(account.id);
        searchOperation.fromState(filters, programActivityIdMap);

        return searchOperation.spendingByAwardTableParams({ account, filters }).filters;
    }, [account, filters, programActivityIdMap]);

    const {
        data: countData,
        error: countError,
        isLoading: countLoading
    } = useResultsCount(filters, 'awards', undefined, baseFilters);

    const counts = countData?.data?.results ?? {};
    const tableType = selectedTab ?? getDefaultTab(counts, tableTypes);

    // wait for the counts (which decide the default tab) before requesting rows
    const accountFilters = useMemo(() => {
        if (!countData) return null;

        return { ...baseFilters, award_type_codes: awardTypeGroups[tableType] };
    }, [baseFilters, countData, tableType]);

    const defaultField = defaultSort(tableType);

    const sort = getEffectiveSort(
        requestedSort,
        columns[tableType].data,
        defaultField,
        awardTableColumnTypes[defaultField]
    );

    const {
        isLoading,
        error: searchError,
        results,
        total,
        lastPage
    } = useResultsTableSearch(
        filters, tableType, 'awards', resultLimit, sort, false, page, columns, accountFilters
    );

    const inFlight = countLoading || isLoading;
    const error = !!countError || !!searchError;

    const switchTab = (tab) => {
        setSelectedTab(tab);
        setPage(1);
    };

    const loadNextPage = () => {
        // check if request is already in-flight
        if (inFlight) {
            // in-flight, ignore this request
            return;
        }

        // check if more pages are available
        if (!lastPage) {
            // more pages are available, load them
            setPage((prevState) => prevState + 1);
        }
    };

    const updateSort = (field, direction) => {
        setSort({ field, direction });
        setPage(1);
    };

    const tabsWithCounts = tableTypes.map((type) => ({
        ...type,
        count: counts[type.internal],
        disabled: inFlight || counts[type.internal] === 0
    }));

    return (
        <>
            <SectionHeader
                title="Spending by Prime Award"
                titleTooltip={{ component: false }}
                descTooltip={{ component: false }} />
            <hr className="results-divider" />
            <ResultsTableSection
                error={error}
                inFlight={inFlight}
                results={results}
                columns={columns[tableType]}
                sort={sort}
                tableTypes={tabsWithCounts}
                currentType={tableType}
                tableInstance={tableInstance}
                switchTab={switchTab}
                updateSort={updateSort}
                loadNextPage={loadNextPage}
                spendingLevel="awards"
                page={page}
                setPage={setPage}
                total={total}
                resultsLimit={resultLimit}
                setResultLimit={setResultLimit}
                resultsCount={counts[tableType]}
                federalAccountPage />
        </>
    );
};

export default AccountAwardsContainer;
