/**
 * AccountAwardsContainer.jsx
 * Created by Kevin Li 4/13/17
 */
import React, { useState, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { uniqueId } from 'lodash-es';
import { SectionHeader } from 'data-transparency-ui';

import { measureTableHeader } from 'helpers/textMeasurement';
import { getDefaultTab, getEffectiveSort } from 'helpers/accountAwardsTabHelper';
import { awardTableColumnTypes } from 'dataMapping/search/awardTableColumnTypes';
import { awardTypeGroups } from 'dataMapping/search/awardType';
import { defaultColumns, defaultSort } from 'dataMapping/search/awardTableColumns';
import { tableTypes, subTypes } from 'dataMapping/search/resultsView/table';
import AccountAwardSearchOperation from 'models/v1/account/queries/AccountAwardSearchOperation';
import useResultsCount from 'containers/search/resultsView/useResultsCount';
import useResultsTableSearch from 'containers/search/resultsView/useResultsTableSearch';
import ResultsTableSection from 'components/search/resultsView/table/ResultsTableSection';

const propTypes = {
    account: PropTypes.object,
    filters: PropTypes.object,
    spendingLevel: PropTypes.string
};

const AccountAwardsContainer = ({ account, filters, spendingLevel = 'awards' }) => {
    const [tableInstance] = useState(`${uniqueId()}`);
    const [columns, setColumns] = useState({});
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
        searchOperation.fromState(filters);

        return searchOperation.spendingByAwardTableParams({ account, filters }).filters;
    }, [account, filters]);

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
        columns[tableType]?.data,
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

    const createColumn = (col) => {
        // create an object that integrates with the expected column data structure used by
        // the table component

        // BODGE: Temporarily only allow descending columns
        const direction = 'desc';
        const width = col.customWidth || measureTableHeader(col.displayName || col.title);

        return {
            columnName: col.title,
            displayName: col.displayName || col.title,
            subtitle: col.subtitle || '',
            width,
            background: col.background || '',
            defaultDirection: direction,
            right: col.right || false
        };
    };

    const loadColumns = () => {
        // in the future, this will be an API call, but for now, read the local data file
        // load every possible table column up front, so we don't need to deal with this when
        // switching tabs
        const columnsTemp = tableTypes.concat(subTypes).reduce((cols, type) => {
            const visibleColumns = defaultColumns(type.internal).map((data) => data.title);
            const parsedColumns = defaultColumns(type.internal).reduce((parsedCols, data) => Object.assign({}, parsedCols, {
                [data.title]: createColumn(data)
            }), {});

            return Object.assign(cols, {
                [type.internal]: {
                    visibleOrder: visibleColumns,
                    data: parsedColumns
                }
            });
        }, {});
        setColumns(Object.assign(columns, columnsTemp));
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
            setPage(page + 1);
        }
    };

    const updateSort = (field, direction) => {
        setSort(Object.assign({
            field,
            direction
        }));
        setPage(1);
    };

    useEffect(() => {
        loadColumns();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (Object.keys(columns).length === 0) {
        return null;
    }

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
                spendingLevel={spendingLevel}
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

AccountAwardsContainer.propTypes = propTypes;

export default connect(
    (state) => ({
        account: state.account.account,
        filters: state.account.filters
    })
)(AccountAwardsContainer);
