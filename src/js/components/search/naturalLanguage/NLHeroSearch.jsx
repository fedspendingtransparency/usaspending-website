/**
 * NLHeroSearch.jsx
 * Created by JD House 12/1/2026
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useDispatch } from 'react-redux';
import { FlexGridRow } from 'data-transparency-ui';
import { sanitizeNLInput } from '../../../helpers/search/naturalLanguage/sanitizeNLInput';
import * as Icons from 'components/sharedComponents/icons/Icons';
import { NL_INPUT_MAX_CHARS } from '../collapsibleSidebar/NLConstants';
import { setIsNLSearchComplete, setSidebarContent, setIsSearchActive } from '../../../redux/actions/sidebar/sidebarActions';
import Analytics from '../../../helpers/analytics/Analytics';
import { NATURAL_LANGUAGE } from '../collapsibleSidebar/SidebarConstants';

const DEFAULT_ICON_PATH = '../../../../img/magnifying-glass-white.svg';

const NLHeroSearch = () => {
    const [inputValue, setInputValue] = useState('');
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const MAX_CHARS = NL_INPUT_MAX_CHARS;

    const handleSmartAssistClick = () => {
        Analytics.event({
            category: 'Smart Assist - Help',
            action: 'Learning Resource Clicked',
            label: 'learn_about_usaspending_ai'
        });
        navigate('/search/smart-assist');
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

    const onClick = () => {
        const query = inputValue?.trim();
        if (!query) {
            return;
        }
        Analytics.event({
            category: 'Smart Assist - Query',
            action: 'Query Submitted',
            label: 'widget'
        });
        // The search page's SidebarWrapper picks the query up from the navigation
        // state and runs the request, showing its own loading state.
        dispatch(setSidebarContent(NATURAL_LANGUAGE));
        dispatch(setIsSearchActive(true));
        dispatch(setIsNLSearchComplete(false));
        navigate('/search', { state: { nlQuery: query } });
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
            <div id="animated-tour-step5" className="hero-smart-assist__link">
                <button
                    type="button"
                    className="hero-smart-assist__link-button"
                    onClick={handleSmartAssistClick}>
                    Learn About USAspending AI Search
                </button>
            </div>
        </FlexGridRow>
    );
};

export default NLHeroSearch;
