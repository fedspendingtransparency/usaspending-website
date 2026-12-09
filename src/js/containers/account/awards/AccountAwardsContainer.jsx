/**
 * AccountAwardsContainer.jsx
 * Created by Kevin Li 4/13/17
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { isCancel } from 'axios';
import { uniqueId } from 'lodash-es';
import { SectionHeader } from 'data-transparency-ui';

import { measureTableHeader } from 'helpers/textMeasurement';
import * as SearchHelper from 'helpers/searchHelper';
import { awardTableColumnTypes } from 'dataMapping/search/awardTableColumnTypes';
import { awardTypeGroups } from 'dataMapping/search/awardType';
import { defaultColumns, defaultSort } from 'dataMapping/search/awardTableColumns';
import { tableTypes, subTypes } from 'dataMapping/search/resultsView/table';
import AccountAwardSearchOperation from 'models/v1/account/queries/AccountAwardSearchOperation';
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
    const [sort, setSort] = useState({
        field: 'Award Amount',
        direction: 'desc'
    });
    const [counts, setCounts] = useState({});
    const [tableType, setTableType] = useState('contracts');
    const [tabCountInFlight, setTabCountInFlight] = useState(true);
    const [tabCountError, setTabCountError] = useState(false);
    const [page, setPage] = useState(1);
    const [resultLimit, setResultLimit] = useState(10);

    const tabCountRequest = useRef(null);

    // build the account-specific API filters for the current tab
    const accountFilters = useMemo(() => {
        const searchOperation = new AccountAwardSearchOperation(account.id);
        searchOperation.fromState(filters);
        searchOperation.awardType = awardTypeGroups[tableType];

        const params = searchOperation.spendingByAwardTableParams({ account, filters });
        params.filters.award_type_codes = awardTypeGroups[tableType];
        return params.filters;
    }, [account, filters, tableType]);

    const {
        isLoading,
        error: searchError,
        results,
        total,
        lastPage
    } = useResultsTableSearch(
        filters, tableType, 'awards', resultLimit, sort, false, page, columns, accountFilters
    );

    const inFlight = tabCountInFlight || isLoading;
    const error = tabCountError || !!searchError;

    const updateFilters = () => {
        setPage(1);
    };

    const switchTab = (tab) => {
        const newState = { tableType: tab };

        const currentSortField = sort.field;

        // check if the current sort field is available in the table type
        const availableFields = columns[tab].data;
        if (!Object.prototype.hasOwnProperty.call(availableFields, currentSortField)) {
            // the sort field doesn't exist, use the table type's default field
            const field = defaultSort(tab);
            const fieldType = awardTableColumnTypes[field];
            let direction = 'desc';

            if (fieldType === 'number') {
                direction = 'asc';
            }

            newState.sort = {
                field,
                direction
            };
        }

        setTableType(tab);
        setPage(1);

        if (newState.sort) {
            setSort(Object.assign(newState.sort));
        }
    };

    const parseTabCounts = (data) => {
        const awardCounts = data.results;
        let firstAvailable = '';
        let i = 0;

        const availableTabs = spendingLevel === 'subawards' ? subTypes : tableTypes;

        // Set the first available award type to the first non-zero entry in the
        while (firstAvailable === '' && i < availableTabs.length) {
            const tableTypeTemp = availableTabs[i].internal;

            if (awardCounts[tableTypeTemp] > 0) {
                firstAvailable = tableTypeTemp;
            }

            i += 1;
        }

        // If none of the award types are populated, set the first available tab to be the
        // first tab in the table
        if (firstAvailable === '') {
            firstAvailable = availableTabs[0].internal;
        }

        setCounts(Object.assign({}, counts, awardCounts));
        switchTab(firstAvailable);
        updateFilters();
    };

    const pickDefaultTab = () => {
        // get the award counts for the current filter set
        if (tabCountRequest.current) {
            tabCountRequest.current.cancel();
        }
        setTabCountInFlight(true);
        setTabCountError(false);

        const searchOperation = new AccountAwardSearchOperation(account.id);
        searchOperation.fromState(filters);
        searchOperation.awardType = awardTypeGroups[tableType];
        const searchParamsTemp = searchOperation.spendingByAwardTableParams({ account, filters });
        const filtersLocal = { ...searchParamsTemp.filters };

        // no need to check if spending level is subawards for data type as
        // speningByAwardTableParams sets data type to awards.
        tabCountRequest.current = SearchHelper.performSpendingByAwardTabCountSearch({
            filters: filtersLocal
        });

        tabCountRequest.current.promise
            .then((res) => {
                parseTabCounts(res.data);
                setTabCountInFlight(false);
                tabCountRequest.current = null;
            })
            .catch((err) => {
                if (!isCancel(err)) {
                    setTabCountInFlight(false);
                    setTabCountError(true);
                    tabCountRequest.current = null;
                    console.log(err);
                }
            });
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

    useEffect(() => {
        pickDefaultTab();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters]);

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
