/**
 * SidebarWrapper.jsx
 * Created by Andrea Blackwell 11/05/2024
 **/

import React, { useEffect, useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import PropTypes from 'prop-types';
import useIsMobile from 'hooks/useIsMobile';
import restoreFiltersWithHash from 'helpers/search/restoreFiltersWithHash';

import SidebarContent from './SidebarContent';
import MobileSidebarContent from './MobileSidebarContent';
import NLSidebarButtons from './NLSidebarButtons';
import AboutTheDataLink from 'components/sharedComponents/AboutTheDataLink';
import NLSidebarContent from './NLSidebarContent';
import { FILTERS } from './SidebarConstants';
import Analytics from '../../../helpers/analytics/Analytics';
import useRequestNLSearch from './useRequestNLSearch';
import { RESPONSE_TYPE, NL_INPUT_MAX_CHARS } from './NLConstants';
import { sanitizeNLInput } from 'helpers/search/naturalLanguage/sanitizeNLInput';
import { setIsNLSearchComplete, setIsNLSearchError, setIsSearchActive, setNLQuery } from '../../../redux/actions/sidebar/sidebarActions';
import useFetchDataFromHash from './useFetchDataFromHash';
import useFilterChangeAnalytics from './useFilterChangeAnalytics';

const propTypes = {
    showMobileFilters: PropTypes.bool,
    setShowMobileFilters: PropTypes.func,
    mobileSidebarContent: PropTypes.string,
    sidebarIsOpen: PropTypes.bool,
    setSidebarIsOpen: PropTypes.func
};

const SidebarWrapper = React.memo(function SidebarWrapper({
    showMobileFilters,
    setShowMobileFilters,
    mobileSidebarContent,
    sidebarIsOpen,
    setSidebarIsOpen
}) {
    const { isMedium } = useIsMobile();
    const sidebarContent = useSelector((state) => state.sidebar.sidebarContent);
    const isSearchActive = useSelector((state) => state.sidebar.isSearchActive);
    const isNLSearchComplete = useSelector((state) => state.sidebar.isNLSearchComplete);
    const nlQuery = useSelector((state) => state.sidebar.nlQuery);

    useFilterChangeAnalytics();

    // query submitted from the homepage hero (NLHeroSearch) arrives through router state
    const location = useLocation();
    const navigate = useNavigate();
    const [heroQuery] = useState(() => (
        location.state?.nlQuery ?
            sanitizeNLInput(location.state.nlQuery).trim().slice(0, NL_INPUT_MAX_CHARS) :
            ''
    ));
    const heroQueryHandled = useRef(false);

    const [text, setText] = useState(heroQuery);
    const [hash, setHash] = useState();

    const dispatch = useDispatch();
    const queryClient = useQueryClient();

    const isDesktopFilters = sidebarContent === FILTERS;
    const isMobileFilters = mobileSidebarContent === FILTERS;
    // the mobile panel's open state is not reset when the window grows past the mobile breakpoint; without this, a
    // panel left open on mobile gives the desktop container the mobile classes (a 352px column) while it renders
    // nothing if the desktop sidebar is collapsed, which shows as an empty white bar
    const isMobilePanelOpen = isMedium && showMobileFilters;

    const { parsedData, fetchNLSearch, cancelQuery, isFetching, fetchingError, isSuccess, clearNLCache } = useRequestNLSearch(text, 'side panel', { cleanupOnUnmount: true });

    const toggleOpened = (e) => {
        e.preventDefault();
        setSidebarIsOpen((prevState) => !prevState);
    };

    const closeSidebar = () => {
        if (isMedium) {
            setShowMobileFilters(false);
        }
        else {
            setSidebarIsOpen(false);
        }
    };

    const keyHandler = (e, func) => {
        if (e.key === 'Enter') {
            func(e);
        }
    };

    const hintOnClick = (e) => {
        if (e?.target.textContent) {
            setText(sanitizeNLInput(e.target.textContent).trim().slice(0, NL_INPUT_MAX_CHARS));
        }
    };

    // append: keep the existing results on screen and stream the new search below them
    const runNLSearch = (query, { append = false } = {}) => {
        if (query?.trim() && typeof fetchNLSearch === 'function') {
            wasCancelled.current = false;
            if (!append) {
                clearNLCache();
            }
            // reset so an identical hash from a repeated search will trigger
            // a fetch to the hash endpoint, and drop its cached result so the
            // stale response can't be reused to set the active state
            if (hash) {
                queryClient.removeQueries({ queryKey: [`hash-${hash}`] });
            }
            setHash(undefined);
            fetchNLSearch(query, { append });
            dispatch(setIsNLSearchComplete(false));
            dispatch(setIsNLSearchError(false));
        }
        Analytics.event({
            category: 'Smart Assist - Query',
            action: 'Query Submitted',
            label: 'side panel'
        });
    };

    // optionally accepts a query (e.g. a selected suggestion) that hasn't been rendered into `text` yet
    const startNLSearch = (query = text, options) => runNLSearch(query, options);

    const request = useRef();
    const wasCancelled = useRef(false);

    const handleCancelQuery = () => {
        wasCancelled.current = true;
        if (request.current) {
            request.current.cancel();
            request.current = null;
        }
        if (typeof cancelQuery === 'function') {
            cancelQuery();
            dispatch(setIsNLSearchComplete(true));
        }
    };

    const { filterResults, hashError, loadResultsView, hashSuccess } = useFetchDataFromHash(hash);

    useEffect(() => {
        if (fetchingError) {
            dispatch(setIsNLSearchError(true));
        }

        if (hashError) {
            dispatch(setIsNLSearchError(true));
        }

        dispatch(setIsNLSearchComplete(!isFetching));

        // check if the results is a filter object if not, show the hash error page
        if (filterResults?.filters && Object.keys(filterResults.filters).length > 0 && hashSuccess) {
            // a hash that came from a Smart Assist search carries its search id; only mark the
            // search active when its filters were actually restored
            dispatch(setIsSearchActive(Boolean(filterResults.smartAssistSearchId)));
            // keep this as the last dispatch: useFilterChangeAnalytics treats any filter change as a manual
            // edit unless the most recent action is RESTORE_HASHED_FILTERS, and a manual edit ends the NL search
            restoreFiltersWithHash(dispatch, hash, filterResults.filters);
        }
    }, [filterResults, hashSuccess, hashError, fetchingError]);

    useEffect(() => {
        if (hash) {
            loadResultsView();
        }
    }, [hash]);

    // run the hero's query once on mount. Keep this after the effects above that dispatch
    // setIsNLSearchComplete on mount, otherwise they would mark the new search as complete.
    // The ref guards against StrictMode's double effect.
    useEffect(() => {
        if (heroQuery && !heroQueryHandled.current) {
            heroQueryHandled.current = true;
            // drop the hero's query from the history entry so a refresh or back/forward
            // doesn't re-run it; the URL keeps only its query params (e.g. ?hash=)
            navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
            runNLSearch(heroQuery);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (wasCancelled.current) {
            return;
        }

        if (isSuccess && parsedData && Object.keys(parsedData).length > 0) {
            // the latest one, since a selected suggestion streams a second search onto the first
            const done = parsedData.findLast((res) => res.type === RESPONSE_TYPE.SEARCH_COMPLETE);

            if (done?.result) {
                setHash(done.result);
            }
            dispatch(setIsNLSearchComplete(!isFetching));
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parsedData, isSuccess, isFetching]);

    useEffect(() => {
        if (nlQuery) {
            setText(sanitizeNLInput(nlQuery).trim().slice(0, NL_INPUT_MAX_CHARS));
            // consume it so a later remount doesn't reuse a stale query
            dispatch(setNLQuery(''));
        }
    }, [nlQuery, dispatch]);

    const renderDesktopSidebar = () => (
        <div className="collapsible-sidebar-header">
            <div className="sidebar-title-row">
                <h2 className="sidebar-title">
                    {isDesktopFilters ? 'Advanced Search' : 'Smart Assist'}
                </h2>
                {!isDesktopFilters && <span className="sidebar-beta-badge">BETA</span>}
                <div
                    onClick={toggleOpened}
                    onKeyDown={(e) => {
                        keyHandler(e, toggleOpened);
                    }}
                    role="button"
                    className="sidebar-close"
                    aria-label="Close"
                    tabIndex={0}>
                    <FontAwesomeIcon className="close" icon="close" />
                </div>
            </div>

            { isDesktopFilters ?
                (
                    <>
                        <div className="link">
                            <AboutTheDataLink slug="data-elements">
                                Learn more about filters
                            </AboutTheDataLink>
                        </div>
                        <SidebarContent />
                    </>
                ) :
                (
                    <NLSidebarContent
                        hintOnClick={hintOnClick}
                        text={text}
                        setText={setText}
                        startNLSearch={startNLSearch}
                        data={parsedData}
                        cancelQuery={handleCancelQuery} />
                )}
        </div>
    );

    const renderMobileSidebar = () => (
        <div className={`collapsible-sidebar-header ${isMobileFilters ? '' : 'is-nl'}`}>
            <div className="sidebar-title-row">
                <h2 className="sidebar-title">
                    {isMobileFilters ? 'Filter' : 'Smart Assist'}
                </h2>
                <div
                    onClick={closeSidebar}
                    onKeyDown={(e) => {
                        keyHandler(e, closeSidebar);
                    }}
                    role="button"
                    className="sidebar-close"
                    aria-label="Close"
                    tabIndex={0}>
                    <FontAwesomeIcon className="close" icon="close" />
                </div>
            </div>

            { isMobileFilters ?
                (
                    <>
                        <div className="link">
                            <AboutTheDataLink slug="data-elements">
                                Learn more about filters
                            </AboutTheDataLink>
                        </div>
                        <MobileSidebarContent
                            setShowMobileFilters={setShowMobileFilters}
                            mobileSidebarContent={mobileSidebarContent}
                            showMobileFilters={showMobileFilters} />
                    </>
                ) :
                (
                    <NLSidebarContent
                        hintOnClick={hintOnClick}
                        text={text}
                        setText={setText}
                        startNLSearch={startNLSearch}
                        data={parsedData}
                        cancelQuery={handleCancelQuery} />
                )}
        </div>
    );

    return (
        <>
            <NLSidebarButtons
                sidebarContent={sidebarContent}
                setSidebarIsOpen={toggleOpened}
                sidebarIsOpen={sidebarIsOpen}
                isMedium={isMedium}
                setShowMobileFilters={setShowMobileFilters}
                isActiveNlSearch={isSearchActive && !isNLSearchComplete} />
            {/* Eventually remove search-sidebar css */}
            <div
                className={`search-collapsible-sidebar-container search-sidebar sticky ${
                    sidebarIsOpen || isMobilePanelOpen ? 'opened' : ''
                } ${
                    isMobilePanelOpen ? 'mobile' : ''}`}>

                { isMedium ?
                    showMobileFilters && renderMobileSidebar() :
                    sidebarIsOpen && renderDesktopSidebar()}
            </div>
        </>
    );
});

SidebarWrapper.propTypes = propTypes;
export default SidebarWrapper;
