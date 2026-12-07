/**
 * SearchPage.jsx
 * * Created by Andrea Blackwell November 4, 2024
 * **/

import React, { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { Helmet } from 'react-helmet';
import { useDispatch } from "react-redux";
import useIsMobile from "hooks/useIsMobile";

import * as MetaTagHelper from 'helpers/metaTagHelper';
import FullDownloadModalContainer from
    'containers/search/modals/fullDownload/FullDownloadModalContainer';
import PageWrapper from 'components/sharedComponents/PageWrapper';
import { showModal } from "redux/actions/modal/modalActions";

import TooltipContext from "context/TooltipContext";
import ResultsView from "./resultsView/ResultsView";
import CollapsibleSidebar from "./collapsibleSidebar/SidebarWrapper";
import MobileFilterButton from "./mobile/MobileFilterButton";
import searchPageToolBarComponents from "./header/SearchPageToolBarComponents";
import QueryBuilder from 'components/search/queryBuilder/QueryBuilder';


require('pages/search/searchPage.scss');


const propTypes = {
    download: PropTypes.object,
    appliedFilters: PropTypes.object,
    downloadAvailable: PropTypes.bool,
    downloadInFlight: PropTypes.bool,
    noFiltersApplied: PropTypes.bool,
    hash: PropTypes.string,
    queryParam: PropTypes.object,
    awardsCount: PropTypes.number,
    transactionsCount: PropTypes.number,
    subawardsCount: PropTypes.number,
    spending_level: PropTypes.array,
    applyStagedFilters: PropTypes.func,
    resetFilters: PropTypes.func

};

const SearchPage = ({
    download,
    appliedFilters,
    downloadAvailable,
    downloadInFlight,
    noFiltersApplied,
    hash,
    queryParam,
    awardsCount,
    transactionsCount,
    subawardsCount,
    spending_level,
    applyStagedFilters,
    resetFilters

}) => {
    const [tooltipData, setTooltipData] = useState({
        top: 0, left: 0, display: 'none', tooltip: <></>
    });
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const [mobileSidebarContent, setMobileSidebarContent] = useState("filters");
    const [sidebarIsOpen, setSidebarIsOpen] = useState(true);
    const [filterCount, setFilterCount] = useState(0);
    const [showFullDownload, setShowFullDownload] = useState(false);
    const [stateHash, setStateHash] = useState(hash);

    const dispatch = useDispatch();
    const { isMedium } = useIsMobile();
    const searchContents = useRef(null);

    const handleShareDispatch = (url) => {
        dispatch(showModal(url));
    };

    // Toggle whether or not to show the mobile filter view
    const toggleMobileFilters = () => {
        setShowMobileFilters((prevState) => !prevState);
    };

    // Hides the full download modal
    const hideDownloadModal = () => {
        setShowFullDownload(false);
    };

    useEffect(() => {
        setStateHash(hash);
    }, [hash]);

    return (
        <PageWrapper
            pageName="Advanced Search"
            classNames={`usa-da-search-page v2 ${
                showMobileFilters && sidebarIsOpen ? 'fixed-body' : ''
            }`}
            title="Advanced Search"
            metaTagProps={MetaTagHelper.getSearchPageMetaTags(stateHash)}
            toolBarComponents={
                searchPageToolBarComponents(
                    isMedium,
                    downloadAvailable,
                    downloadInFlight,
                    hash,
                    setShowFullDownload,
                    handleShareDispatch,
                    queryParam
                )
            }
            filters={appliedFilters}>
            <div id="main-content" role="main">
                <QueryBuilder
                    onSubmit={applyStagedFilters}
                    onReset={resetFilters} />
                <div className="search-contents v2" ref={searchContents}>
                    <TooltipContext value={(tt) => setTooltipData(tt)}>
                        <CollapsibleSidebar
                            hash={hash}
                            showMobileFilters={showMobileFilters}
                            setShowMobileFilters={setShowMobileFilters}
                            mobileSidebarContent={mobileSidebarContent}
                            sidebarIsOpen={sidebarIsOpen}
                            setSidebarIsOpen={setSidebarIsOpen} />
                    </TooltipContext>
                    <div
                        className="new-tooltip__tooltip-wrapper"
                        style={{
                            top: tooltipData.top,
                            left: tooltipData.left,
                            display: tooltipData.display
                        }}>
                        <div className="tooltip-wrapper">
                            <div className="tooltip-pointer" />
                            {tooltipData.tooltip}
                        </div>
                    </div>
                    <MobileFilterButton
                        filterCount={filterCount}
                        showMobileFilters={showMobileFilters}
                        sidebarOpen={sidebarIsOpen}
                        setSidebarIsOpen={setSidebarIsOpen}
                        mobileSidebarContent={mobileSidebarContent}
                        setMobileSidebarContent={setMobileSidebarContent}
                        toggleMobileFilters={toggleMobileFilters} />
                    <Helmet>
                        <link
                            href="https://api.mapbox.com/mapbox-gl-js/v2.11.1/mapbox-gl.css"
                            rel="stylesheet"
                            crossOrigin="anonymous"
                            integrity="sha384-JnF4GvwrnLggHxx0ORCeHombtPxfqigY/GeEvbdv0Uy5qrCAuAyN3AulKRA+VAPr" />
                    </Helmet>
                    <ResultsView
                        showMobileFilters={showMobileFilters}
                        isMobile={isMedium}
                        noFiltersApplied={noFiltersApplied}
                        hash={hash}
                        setFilterCount={setFilterCount} />
                </div>
                <FullDownloadModalContainer
                    download={download}
                    mounted={showFullDownload}
                    hideModal={hideDownloadModal}
                    awardsCount={awardsCount}
                    transactionsCount={transactionsCount}
                    subawardsCount={subawardsCount}
                    spending_level={spending_level} />
            </div>
        </PageWrapper>
    );
};

SearchPage.propTypes = propTypes;
export default SearchPage;
