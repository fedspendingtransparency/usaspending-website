import React, { useContext } from 'react';
import { ErrorMessage, LoadingMessage, NoResultsMessage } from "data-transparency-ui";
import PropTypes from "prop-types";

import IsMobileContext from "../../../../context/IsMobileContext";
import MobileSort from "../../mobile/MobileSort";
import SectionDataTable from "./SectionDataTable";

const propTypes = {
    openAccordion: PropTypes.bool,
    sectionName: PropTypes.string,
    isError: PropTypes.bool,
    isLoading: PropTypes.bool,
    hasNoData: PropTypes.bool,
    viewType: PropTypes.string,
    table: PropTypes.oneOfType([PropTypes.element, PropTypes.bool]),
    columns: PropTypes.array,
    rows: PropTypes.array,
    nextPage: PropTypes.func,
    previousPage: PropTypes.func,
    hasNextPage: PropTypes.bool,
    hasPreviousPage: PropTypes.bool,
    mobileDropdownOptions: PropTypes.array,
    sortDirection: PropTypes.string,
    setSortDirection: PropTypes.func,
    activeField: PropTypes.string,
    setActiveField: PropTypes.func,
    sort: PropTypes.object,
    setSort: PropTypes.func,
    sortBy: PropTypes.func,
    tableColumns: PropTypes.object,
    downloadComponent: PropTypes.oneOfType([PropTypes.element, PropTypes.string]),
    children: PropTypes.element
};

const SearchSectionWrapperContent = ({
    openAccordion,
    sectionName,
    isError,
    isLoading,
    hasNoData,
    viewType,
    table,
    columns,
    rows,
    nextPage,
    previousPage,
    hasNextPage,
    hasPreviousPage,
    mobileDropdownOptions,
    sortDirection,
    setSortDirection,
    activeField,
    setActiveField,
    sort,
    setSort,
    sortBy,
    tableColumns,
    downloadComponent,
    children
}) => {
    const { isTablet } = useContext(IsMobileContext);

    const message = () => {
        if (isLoading) {
            return <LoadingMessage />;
        }
        else if (isError) {
            return <ErrorMessage />;
        }
        else if (hasNoData) {
            return <NoResultsMessage />;
        }

        return <></>;
    };

    const content = () => {
        if (table) {
            return table;
        }

        return (
            <SectionDataTable
                columns={columns}
                rows={rows}
                sortBy={sortBy}
                activeField={activeField}
                sortDirection={sortDirection}
                manualSort
                sectionName={sectionName}
                nextPage={nextPage}
                previousPage={previousPage}
                hasNextPage={hasNextPage}
                hasPreviousPage={hasPreviousPage} />
        );
    };

    return (
        <>
            { !openAccordion && (
                <div
                    className={
                        `search__section-wrapper-content new-results-view search__${sectionName}`
                    }>
                    {
                        isError || isLoading || hasNoData ?
                            message() :
                            (
                                <>
                                    {((viewType === "table" || sectionName === "table") && isTablet) ?
                                        (
                                            <MobileSort
                                                columns={columns}
                                                options={mobileDropdownOptions}
                                                sortDirection={sortDirection}
                                                setSortDirection={setSortDirection}
                                                activeField={activeField}
                                                field={sort?.field}
                                                setActiveField={setActiveField}
                                                sortBy={sortBy}
                                                sort={sort}
                                                tableColumns={tableColumns?.data}
                                                setSort={setSort} />
                                        ) :
                                        null}
                                    {downloadComponent}
                                    {viewType === "table" ?
                                        content() :
                                        children}
                                </>
                            )
                    }
                </div>
            )}
        </>
    );
};

SearchSectionWrapperContent.propTypes = propTypes;
export default SearchSectionWrapperContent;
