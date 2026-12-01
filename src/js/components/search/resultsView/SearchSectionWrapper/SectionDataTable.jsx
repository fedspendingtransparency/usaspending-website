/**
 * SectionDataTable.jsx
 *  Created by Andrea Blackwell 04/29/2024
 *  */

import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { Pagination, Table } from 'data-transparency-ui';
import { mediumScreen } from 'dataMapping/shared/mobileBreakpoints';
import { throttle } from 'lodash-es';
import CategoriesPagination from '../categories/CategoriesPagination';

const propTypes = {
    sortDirection: PropTypes.string,
    activeField: PropTypes.string,
    columns: PropTypes.arrayOf(PropTypes.object),
    rows: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.object, PropTypes.array])),
    manualSort: PropTypes.bool,
    sortBy: PropTypes.func,
    sectionName: PropTypes.string,
    nextPage: PropTypes.func,
    previousPage: PropTypes.func,
    hasNextPage: PropTypes.bool,
    hasPreviousPage: PropTypes.bool
};

const SectionDataTable = (props) => {
    const { sortDirection, activeField } = props;
    const [currentPage, setCurrentPage] = useState(1);
    const [windowWidth, setWindowWidth] = useState(0);
    const [isMobile, setIsMobile] = useState(window.innerWidth < mediumScreen);

    const pageSize = 10;
    const columns = props.columns;

    const maxRows = props.rows || [];
    const lastPage = Math.max(1, Math.ceil(maxRows.length / pageSize));
    const page = Math.min(currentPage, lastPage);

    // derive the visible page from the props so re-sorted or new data always shows up
    const rows = props.manualSort ?
        maxRows.slice((page - 1) * pageSize, page * pageSize) :
        maxRows;

    // keep state in sync with the clamped page so a stale larger page doesn't resurface later
    if (currentPage !== page) {
        setCurrentPage(page);
    }

    const changePage = (newPage) => {
        if (props.manualSort) {
            setCurrentPage(newPage);
        }
    };

    const updateSort = (field, direction) => {
        setCurrentPage(1);
        props.sortBy(field, direction);
    };

    useEffect(() => {
        const handleResize = throttle(() => {
            const newWidth = window.innerWidth;
            if (windowWidth !== newWidth) {
                setWindowWidth(newWidth);
                setIsMobile(newWidth < mediumScreen);
            }
        }, 50);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [windowWidth]);

    return (
        <>
            <Table
                classNames="table-for-new-search-page award-results-table-dtui"
                currentSort={{ direction: sortDirection, field: activeField }}
                updateSort={updateSort}
                columns={columns}
                isMobile={isMobile}
                isStacked
                newResultsView
                rows={rows} />
            {props.sectionName === 'categories' ?
                (
                    <CategoriesPagination
                        nextPage={props.nextPage}
                        previousPage={props.previousPage}
                        hasNextPage={props.hasNextPage}
                        hasPreviousPage={props.hasPreviousPage} />
                ) :
                (
                    <Pagination
                        resultsText
                        totalItems={maxRows.length}
                        pageSize={pageSize}
                        currentPage={page}
                        changePage={changePage} />
                )}
        </>
    );
};

SectionDataTable.propTypes = propTypes;
export default SectionDataTable;
