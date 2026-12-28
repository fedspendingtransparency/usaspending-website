/**
 * NLSearchGovSpending.jsx/
 * Created by Trey Morgan 8/12/2026
 */

import React, { useState, useRef, useEffect } from 'react';
import { isCancel } from 'axios';
import { useNavigate } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useDispatch } from 'react-redux';
import { FlexGridRow, FlexGridCol, CardContainer, CardBody, Button } from 'data-transparency-ui';
import NLSearchSuggestionsIcon from './NLSearchSuggestionsIcon';
import { searchGovSpendingData } from './NLData';
import PropTypes from 'prop-types';
import { sanitizeNLInput } from '../../../helpers/search/naturalLanguage/sanitizeNLInput';
import * as Icons from 'components/sharedComponents/icons/Icons';
import { RESPONSE_TYPE, NL_INPUT_MAX_CHARS, SMART_ASSIST_ROUTE } from '../collapsibleSidebar/NLConstants';
import useRequestNLSearch from '../collapsibleSidebar/useRequestNLSearch';
import { setResult } from 'redux/actions/search/searchViewActions';
import { restoreUrlHash, parseRemoteFilters } from 'helpers/searchHelper';
import restoreFiltersWithHash from 'helpers/search/restoreFiltersWithHash';
import { setIsNLSearchComplete, setSidebarContent, setIsSearchActive, setNLQuery } from '../../../redux/actions/sidebar/sidebarActions';
import Analytics from '../../../helpers/analytics/Analytics';
import { NATURAL_LANGUAGE } from '../collapsibleSidebar/SidebarConstants';

const DEFAULT_ICON_PATH = '../../../../img/magnifying-glass-white.svg';

const promptTemplates = [
    'Show awards that went to [recipient].',
    'Show federal spending during [time period].',
    'Show awards with a place of performance in [location].',
    'Show federal spending in [industry].',
    'Show me [award type(s)] over the past 5 years.'
];

const placeholdersDisableArray = promptTemplates.map((str) => str.match(/\[[^\]]+]/)[0]);

const propTypes = {
    isFilters: PropTypes.bool
};

const NLSearchGovSpending = ({ isFilters = false }) => {
    const [inputValue, setInputValue] = useState('');
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { parsedData, fetchNLSearch, isFetching } = useRequestNLSearch(inputValue, 'widget');
    // The stream cache is shared with the sidebar and outlives this widget, so on mount it can hold the
    // previous search's completed result. Only act on a result once this instance has started a request;
    // otherwise remounting (e.g. after "Reset Filters") would re-apply the old search's filters.
    const hasRequested = useRef(false);
    const startNLSearch = () => {
        if (inputValue?.trim() && typeof fetchNLSearch === 'function') {
            hasRequested.current = true;
            // Don't clear the cache here: this widget is unmounted by the results view right after submitting,
            // and removing the query would leave the new request observed only by this widget. TanStack
            // cancels a request whose last observer unmounts, before the sidebar can attach to it. Refetching
            // the existing query keeps the sidebar attached and already resets the previous stream.
            fetchNLSearch();
        }
    };

    const MAX_CHARS = NL_INPUT_MAX_CHARS;

    const handleSmartAssistClick = () => {
        Analytics.event({
            category: 'Smart Assist - Help',
            action: 'Learning Resource Clicked',
            label: 'learn_about_usaspending_ai'
        });
        navigate(SMART_ASSIST_ROUTE);
    };

    const handleInputChange = (event) => {
        setInputValue(sanitizeNLInput(event.target.value));
    };
    const handleClear = (event) => {
        event.preventDefault();
        setInputValue('');
        Analytics.event({
            category: 'Smart Assist - Query',
            action: 'Input Cleared',
            label: 'widget'
        });
    };

    const request = useRef();
    const wasCancelled = useRef(false);

    useEffect(() => {
        if (wasCancelled.current) {
            return;
        }

        if (hasRequested.current && !isFetching && parsedData && Object.keys(parsedData).length > 0) {
            const done = parsedData.find((res) => {
                if (res.type === RESPONSE_TYPE.SEARCH_COMPLETE) {
                    return res;
                }
            });

            if (done?.result) {
                const nlHash = done.result;
                if (request.current) {
                    request.current.cancel();
                }

                request.current = restoreUrlHash({
                    hash: nlHash
                });

                request.current.promise
                    .then((res) => {
                        const filtersInImmutableStructure = parseRemoteFilters(res.data.filter);

                        if (filtersInImmutableStructure) {
                            restoreFiltersWithHash(dispatch, nlHash, filtersInImmutableStructure);
                        }
                        else {
                            console.error('Error fetching filters from hash');
                            // don't leave a previous search's id behind
                            dispatch(setResult(null));
                            // TODO: corrupt hash redirect to error page.
                            // No such page as /hash-error, need to update
                            navigate('/hash-error', { replace: true });
                        }
                        request.current = null;
                    })
                    .catch((err) => {
                        if (!isCancel(err)) {
                            console.error('Error fetching filters from hash: ', err);
                            // remove hash since corresponding filter selections aren't retrievable.
                            request.current = null;
                        }
                    });
            }
        }

        dispatch(setIsNLSearchComplete(!isFetching));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parsedData, isFetching]);

    const onClick = () => {
        startNLSearch();
        dispatch(setNLQuery(inputValue.trim().slice(0, MAX_CHARS)));
        dispatch(setSidebarContent(NATURAL_LANGUAGE));
        dispatch(setIsSearchActive(true));
    };

    const disableNLSearchButton = placeholdersDisableArray.some((sub) => inputValue.includes(sub));

    return (
        <section className={`search-gov-spending__section ${isFilters ? ' filter-spacing' : ''}`}>
            <FlexGridRow className="search-gov-spending__row">
                <div className="search-gov-spending__label-icon-container">
                    <NLSearchSuggestionsIcon
                        variant="gov-spending"
                        label="Search government spending using Smart Assist"
                        icon="sparkles" />
                </div>
                <div id="animated-tour-step5" className="search-gov-spending__link">
                    <Button
                        copy="Learn about Smart Assist"
                        onClick={handleSmartAssistClick}
                        buttonTitle="Learn about Smart Assist"
                        buttonSize="md"
                        buttonType="text"
                        backgroundColor="light"
                        textAlignment="left"
                        imageAlignment="right"
                        image={(
                            <div className="button-icon-container">
                                <FontAwesomeIcon
                                    className="button-icon"
                                    icon="arrow-up-right" />
                            </div>
                        )} />
                </div>
                {isFilters && (
                    <>
                        <span className="search-gov-spending__question">Find information about contracts, grants, loans, and other government spending.</span>
                        <div className="search-gov-spending__input-container">
                            <div className="search-gov-spending__clear-container">
                                <input
                                    maxLength={MAX_CHARS}
                                    name="search gov spending input"
                                    className="search-gov-spending__input"
                                    type="text"
                                    id="nl-input"
                                    value={inputValue}
                                    onChange={handleInputChange}
                                    placeholder="Type a request for award information, or choose from a category below." />
                                {inputValue.length > 0 && (
                                    <button
                                        className="clear-button"
                                        id="nl-clear-button"
                                        aria-label="Clear Input"
                                        title="Clear Input"
                                        onClick={handleClear}>
                                        <Icons.Close alt="Clear search input" />
                                    </button>
                                )}
                            </div>
                            <button
                                onClick={onClick}
                                className="search-gov-spending__input-button"
                                disabled={disableNLSearchButton}
                                aria-label={`Smart Assist search button.${
                                    disableNLSearchButton ? ' Replace the [bracketed] text to search.' : ''
                                }`}>
                                <img src={DEFAULT_ICON_PATH} alt="Icon for Search Button" />
                            </button>
                        </div>
                        <div className="search-gov-spending__prompt-container">
                            <div className="search-gov-spending__tablet-prompt-wrapper">
                                <span className="search-gov-spending__prompt-title">BUILD A PROMPT AROUND:</span>
                            </div>

                            <div className="search-gov-spending__button-container">
                                <button
                                    value={promptTemplates[0]}
                                    onClick={handleInputChange}
                                    className="search-gov-spending__prompt-button">
                                    Recipient
                                </button>
                                <button
                                    value={promptTemplates[1]}
                                    onClick={handleInputChange}
                                    className="search-gov-spending__prompt-button">
                                    Time Period
                                </button>
                                <button
                                    value={promptTemplates[2]}
                                    onClick={handleInputChange}
                                    className="search-gov-spending__prompt-button">
                                    Location
                                </button>
                                <button
                                    value={promptTemplates[3]}
                                    onClick={handleInputChange}
                                    className="search-gov-spending__prompt-button">
                                    Industry
                                </button>
                                <button
                                    value={promptTemplates[4]}
                                    onClick={handleInputChange}
                                    className="search-gov-spending__prompt-button">
                                    Award Type
                                </button>
                            </div>
                        </div>

                    </>
                )}

                {!isFilters && (
                    <div className="search-gov-spending__container">
                        <div className="search-gov-spending__header">
                            HOW IT WORKS:
                        </div>
                        <FlexGridRow className="search-gov-spending__card-row">
                            {searchGovSpendingData.map((cardData) => (
                                <FlexGridCol
                                    className="search-gov-spending__card"
                                    key={`search-gov-spending-card-${cardData.id}`}
                                    mobile={12}
                                    tablet={12}
                                    desktop={4}>

                                    <CardContainer variant="none">
                                        <CardBody customClassName="card-body">
                                            {cardData.icon}
                                        </CardBody>
                                    </CardContainer>
                                </FlexGridCol>
                            ))}
                        </FlexGridRow>
                    </div>
                )}
            </FlexGridRow>
        </section>
    );
};
NLSearchGovSpending.propTypes = propTypes;
export default NLSearchGovSpending;
