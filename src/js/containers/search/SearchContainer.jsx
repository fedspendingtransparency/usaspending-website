/**
 * SearchContainer.jsx
 * Created by Kevin Li 5/30/17
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { isCancel } from 'axios';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { combineQueryParams, getQueryParamString } from 'helpers/queryParams';
import {
    filterStoreVersion, requiredTypes, initialState
} from 'redux/reducers/search/searchFiltersReducer';
import { restoreHashedFilters } from 'redux/actions/search/searchHashActions';
import { clearAllFilters } from 'redux/actions/search/searchFilterActions';
import {
    setAppliedFilterEmptiness, resetAppliedFilters, applyStagedFilters
} from 'redux/actions/search/appliedFilterActions';
import {
    areFiltersDifferent,
    areFiltersEmpty, areFiltersEqual,
    areFiltersSelected,
    generateUrlHash, getObjFromQueryParams,
    restoreUrlHash
} from "helpers/searchHelper";
import useQueryParams from "hooks/useQueryParams";
import SearchPage from 'components/search/SearchPage';
import {
    convertFiltersToAnalyticEvents,
    sendAnalyticEvents,
    sendFieldCombinations
} from './helpers/searchAnalytics';
import useRequestDownloadCount from "./useRequestDownloadCount";
import { storeStructuresAreEqual } from '../../helpers/searchHelper';

require('pages/search/searchPage.scss');

/**
 * Takes Filter Object from API and transforms it to Immutable Data Structures
 * @param {Object} data object to be transformed
 * @returns {Object} Object where every property is an immutable data structure
 */
export const parseRemoteFilters = (data) => {
    // data type check
    if (typeof data !== 'object') {
        console.info("bad data");
        return null;
    }

    const newFilters = data.filters;
    const version = data.version;

    if (version !== filterStoreVersion) {
    // versions don't match, don't populate the filters
    // TODO: Kevin Li - figure out how we want to deal with Redux structure changes when
    //  a URL hash contains data that no longer applies to the current site
        console.info("version mismatch");
        return null;
    }

    // filter type check/null check
    if (!newFilters || typeof newFilters !== 'object') {
        console.info("bad filters")
        return null;
    }

    // convert values to Immutable object types as necessary
    const reduxValues = {};
    Object.keys(newFilters).forEach((key) => {
        const value = newFilters[key];
        if (requiredTypes[key]) {
            // Redux expects an Immutable-typed object
            const ObjType = requiredTypes[key];
            reduxValues[key] = new ObjType(value);
        }
        else {
            reduxValues[key] = value;
        }
    });

    if (!storeStructuresAreEqual(reduxValues, initialState)) {
        // Redux structure and URL hash data mis match
        // return null and send user to error page.
        console.info("store structure mis match.")
        return null;
    }
    
    // send the selected filters to Google Analytics
    const events = convertFiltersToAnalyticEvents(reduxValues);
    sendFieldCombinations(events);
    sendAnalyticEvents(events);
    return reduxValues;
};

const SearchContainer = () => {
    const location = useLocation();
    const { hash: urlHash } = getObjFromQueryParams(location.search);
    const query = useQueryParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchURLParams, setSearchURLParams] = useSearchParams();
    const {
        filters: stagedFilters,
        download,
        appliedFilters: {
            filters: appliedFilters,
            _empty: areAppliedFiltersEmpty
        },
        spending_level
    } = useSelector((state) => state);
    const spendingLevel = useSelector((state) => state.searchView.spendingLevel);
    const [generateHashInFlight, setGenerateHashInFlight] = useState(false);

    const request = useRef(null);
    const areAppliedFiltersEmptyRef = useRef(null);
    const prevAppliedFiltersRef = useRef(null);

    const {
        awardsCount,
        subawardsCount,
        transactionsCount,
        downloadInFlight,
        downloadAvailable
    } = useRequestDownloadCount(
        appliedFilters, urlHash, areAppliedFiltersEmpty, spendingLevel
    );
    const handleApplyStagedFilters = useCallback(() => {
        // Pass stagedFilters to the action
        dispatch(applyStagedFilters(stagedFilters));  // ← Pass stagedFilters here
        dispatch(setAppliedFilterEmptiness(false));

        // Analytics
        const events = convertFiltersToAnalyticEvents(stagedFilters);
        sendFieldCombinations(events);
        sendAnalyticEvents(events);
    }, [dispatch, stagedFilters]);


    const handleResetFilters = useCallback(() => {
        dispatch(resetAppliedFilters());
        dispatch(clearAllFilters());
        dispatch(setAppliedFilterEmptiness(true));

        // Remove hash from URL
        searchURLParams.delete("hash");
        setSearchURLParams(searchURLParams);
    }, [dispatch, searchURLParams, setSearchURLParams]);



    useEffect(() => {
        areAppliedFiltersEmptyRef.current = areAppliedFiltersEmpty;
        prevAppliedFiltersRef.current = appliedFilters;
    }, [areAppliedFiltersEmpty, appliedFilters]);

    const { current: prevAreAppliedFiltersEmpty } = areAppliedFiltersEmptyRef;
    const { current: prevAppliedFilters } = prevAppliedFiltersRef;

    useEffect(() => {
        // receiving filters from previous search via hash.
        const shouldFetchRemoteFilters = (
            urlHash &&
            areFiltersEqual(stagedFilters, initialState)
        );
        if (shouldFetchRemoteFilters) {
            if (request.current) {
                request.current.cancel();
            }
            request.current = restoreUrlHash({
                hash: urlHash
            });
            request.current.promise
                .then((res) => {
                    const filtersInImmutableStructure = parseRemoteFilters(res.data.filter);
                    if (filtersInImmutableStructure) {
                        // apply the filters to both the staged and applied stores
                        dispatch(restoreHashedFilters(filtersInImmutableStructure));
                        dispatch(setAppliedFilterEmptiness(false));
                    }
                    else {
                        console.error('Error fetching filters from hash');
                        // corrupt hash redirect to error page.
                        navigate("/hash-error", { replace: true });
                    }
                    request.current = null;
                })
                .catch((err) => {
                    if (!isCancel(err)) {
                        console.error('Error fetching filters from hash: ', err);
                        // remove hash since corresponding filter selections aren't retrievable.
                        searchURLParams.delete("hash");
                        setSearchURLParams(searchURLParams);
                        request.current = null;
                    }
                });
        }
        else if (areFiltersSelected(appliedFilters) && areFiltersEmpty(stagedFilters)) {
            dispatch(restoreHashedFilters(appliedFilters));
        }
        else if (!urlHash) {
            dispatch(resetAppliedFilters());
            dispatch(clearAllFilters());
        }

        return () => {
            if (request.current) {
                request.current.cancel();
            }
            // clear selected filters so we don't fetch previous search
            // only when query hash is defined b/c if it's a urlHash, we can't know if
            // we're remounting w/ the query hash or going somewhere else
            dispatch(resetAppliedFilters());
            dispatch(clearAllFilters());
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (areAppliedFiltersEmpty && prevAreAppliedFiltersEmpty === false) {
            // all the filters were cleared, reset to a blank hash
            searchURLParams.delete("hash");
            setSearchURLParams(searchURLParams);
            dispatch(resetAppliedFilters());
            dispatch(clearAllFilters());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [areAppliedFiltersEmpty, urlHash]);

    const generateHash = useCallback(() => {
    // POST an API request to retrieve the Redux state
        if (generateHashInFlight) {
            return;
        }
        setGenerateHashInFlight(true);
        // this triggers the loading indicator
        dispatch(setAppliedFilterEmptiness(false));

        request.current = generateUrlHash({
            filters: appliedFilters,
            version: filterStoreVersion
        });
        request.current.promise
            .then((res) => {
                // update the URL with the received hash
                const newQueryParams = combineQueryParams(query, { hash: res.data.hash });
                navigate(`${'/search'}${getQueryParamString(newQueryParams)}`, { replace: true });

                setGenerateHashInFlight(false);
            })
            .catch((err) => {
                if (!isCancel(err)) {
                    console.error(err);
                    setGenerateHashInFlight(false);
                    request.current = null;
                }
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appliedFilters, generateHashInFlight]);

    useEffect(() => {
        /**
         * Conditions where we generate a new hash:
         * (1) First Search: applied filters have changed & are no longer empty
         * (2) Subsequent Searches: same as above except:
         *      (a) urlHash is present and
         *      (b) previous search was not empty
         * NOTE: additional logic is necessary to avoid
         *      false positive where we're loading a previous hash
         * */
        const filtersChangedAndAreSelected = (
            areFiltersSelected(appliedFilters) &&
            areFiltersDifferent(appliedFilters, prevAppliedFilters)
        );
        if (
            (!urlHash && filtersChangedAndAreSelected) ||
            (
                urlHash &&
                filtersChangedAndAreSelected &&
                areFiltersSelected(prevAppliedFilters)
            )
        ) {
            generateHash();
        }
        else if (!urlHash) {
            dispatch(resetAppliedFilters());
            dispatch(clearAllFilters());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appliedFilters, urlHash]);

    useEffect(() => {
        if (
            areFiltersDifferent(appliedFilters, stagedFilters) &&
            areFiltersDifferent(prevAppliedFilters, appliedFilters)
        ) {
            dispatch(restoreHashedFilters(appliedFilters));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appliedFilters, stagedFilters]);

    return (
        <SearchPage
            download={download}
            appliedFilters={appliedFilters}
            downloadAvailable={downloadAvailable}
            downloadInFlight={downloadInFlight}
            noFiltersApplied={areAppliedFiltersEmpty}
            hash={urlHash}
            awardsCount={awardsCount}
            transactionsCount={transactionsCount}
            subawardsCount={subawardsCount}
            queryParam={location.state}
            spending_level={spending_level}
            applyStagedFilters={handleApplyStagedFilters}  // ← Add this
            resetFilters={handleResetFilters}        />
    );
};

export default SearchContainer;

export const SearchContainerRedirectv2 = () => <></>;

