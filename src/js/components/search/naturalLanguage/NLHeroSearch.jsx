/**
 * NLSearchGovSpending.jsx/
 * Created by Trey Morgan 8/12/2026
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { isCancel } from 'axios';
import { useNavigate } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useDispatch } from 'react-redux';
import { FlexGridRow } from 'data-transparency-ui';
import { sanitizeNLInput } from '../../../helpers/search/naturalLanguage/sanitizeNLInput';
import * as Icons from 'components/sharedComponents/icons/Icons';
import { RESPONSE_TYPE, NL_INPUT_MAX_CHARS } from '../collapsibleSidebar/NLConstants';
import useRequestNLSearch from '../collapsibleSidebar/useRequestNLSearch';
import { restoreUrlHash, parseRemoteFilters } from 'helpers/searchHelper';
import { setIsNLSearchComplete, setSidebarContent, setIsSearchActive } from '../../../redux/actions/sidebar/sidebarActions';
import { restoreHashedFilters } from 'redux/actions/search/searchHashActions';
import Analytics from '../../../helpers/analytics/Analytics';
import { NATURAL_LANGUAGE } from '../collapsibleSidebar/SidebarConstants';

const DEFAULT_ICON_PATH = '../../../../img/magnifying-glass-white.svg';

const NLHeroSearch = () => {
    const [inputValue, setInputValue] = useState('');
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { data, refetch, isFetching } = useRequestNLSearch(inputValue, 'widget');
    const startNLSearch = () => {
        if (inputValue?.trim() && typeof refetch === 'function') {
            refetch();
        }
    };

    const MAX_CHARS = NL_INPUT_MAX_CHARS;

    // const handleSmartAssistClick = () => {
    //     Analytics.event({
    //         category: 'Smart Assist - Help',
    //         action: 'Learning Resource Clicked',
    //         label: 'learn_about_usaspending_ai'
    //     });
    //     navigate('/search/smart-assist');
    // };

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

    const parsedData = useMemo(() => data?.split('\n')
        .filter((line) => line.trim() !== '')
        .map((line) => JSON.parse(line)),
    [data]);
    useEffect(() => {
        if (wasCancelled.current) {
            return;
        }

        if (!isFetching && parsedData && Object.keys(parsedData).length > 0) {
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
                            // apply the filters to both the staged and applied stores
                            dispatch(restoreHashedFilters(filtersInImmutableStructure));
                        }
                        else {
                            console.error('Error fetching filters from hash');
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
        console.log("I got clicked")
        startNLSearch();
        dispatch(setSidebarContent(NATURAL_LANGUAGE));
        dispatch(setIsSearchActive(true));
    };
    return (
        <FlexGridRow className="hero-smart-assist__content">
            <div className="hero-smart-assist__top-title">THE OFFICIAL SOURCE OF GOVERNMENT SPENDING</div>
            <h1 className="hero-smart-assist__main-title">
                <span className="title-intro">
                    <span className="title-icon">
                        <FontAwesomeIcon icon="sparkles" />
                    </span>
                    <span className="title-hello">Hello,</span>
                    {' '}
                    search government spending using
                </span>
                {' '}
                <br className="title-break" />
                <span className="title-product">
                    Smart Assist
                    <span className="beta-label">BETA</span>
                </span>
            </h1>

            <div className="hero-smart-assist__input-container">
                <div className="hero-smart-assist__clear-container">
                    <input
                        maxLength={MAX_CHARS}
                        name="search gov spending input"
                        className="hero-smart-assist__input"
                        type="text"
                        id="nl-input"
                        value={inputValue}
                        onChange={handleInputChange}
                        placeholder="Type a question about government spending, or choose a sample prompt below." />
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
                <button onClick={onClick} className="hero-smart-assist__input-button">
                    <img src={DEFAULT_ICON_PATH} alt="Icon for Search Button" />
                </button>
            </div>

            <div className="hero-smart-assist__prompt-container">
                <div className="hero-smart-assist__tablet-prompt-wrapper">
                    <span className="hero-smart-assist__prompt-title">BUILD A PROMPT AROUND:</span>
                </div>

                <div className="hero-smart-assist__button-container">
                    <button
                        value="How much federal spending went to [recipient]?"
                        onClick={handleInputChange}
                        className="hero-smart-assist__prompt-button">
                        Recipient
                    </button>
                    <button
                        value="What agencies received funding during [time period]?"
                        onClick={handleInputChange}
                        className="hero-smart-assist__prompt-button">
                        Time Period
                    </button>
                    <button
                        value="How much federal funding did [my state] receive?"
                        onClick={handleInputChange}
                        className="hero-smart-assist__prompt-button">
                        Location
                    </button>
                    <button
                        value="How much federal funding went to [industry]?"
                        onClick={handleInputChange}
                        className="hero-smart-assist__prompt-button">
                        Industry
                    </button>
                    <button
                        value="What [contracts/grants] did the Health Care Industry receive?"
                        onClick={handleInputChange}
                        className="hero-smart-assist__prompt-button">
                        Award Type
                    </button>
                </div>
            </div>
            {/* <div id="animated-tour-step5" className="hero-smart-assist__link">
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
            </div> */}
        </FlexGridRow>
    );
};

export default NLHeroSearch;
