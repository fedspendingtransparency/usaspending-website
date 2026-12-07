/**
 * NLHeroSearch.jsx
 * Created by JD House 12/1/2026
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useDispatch } from 'react-redux';
import { FlexGridRow } from 'data-transparency-ui';
import * as Icons from 'components/sharedComponents/icons/Icons';
import { sanitizeNLInput } from 'helpers/search/naturalLanguage/sanitizeNLInput';
import Analytics from 'helpers/analytics/Analytics';
import { setIsNLSearchComplete, setSidebarContent, setIsSearchActive } from 'redux/actions/sidebar/sidebarActions';
import { NL_INPUT_MAX_CHARS, SMART_ASSIST_ROUTE, SMART_ASSIST_QUERY_ANALYTICS } from '../collapsibleSidebar/NLConstants';
import { NATURAL_LANGUAGE } from '../collapsibleSidebar/SidebarConstants';
import SearchIcon from '../../../../img/magnifying-glass-white.svg';

const PROMPTS = [
    { label: 'Recipient', value: 'Show awards that went to [recipient].' },
    { label: 'Time Period', value: 'Show federal spending during [time period].' },
    { label: 'Location', value: 'Show awards with a place of performance in [location].' },
    { label: 'Industry', value: 'Show federal spending in the [industry].' },
    { label: 'Award Type', value: 'Show me [award type(s)] over the past 5 years.' }
];

const NLHeroSearch = () => {
    const [inputValue, setInputValue] = useState('');
    const [activePrompt, setActivePrompt] = useState(null);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleSmartAssistClick = () => {
        Analytics.event({
            category: 'Smart Assist - Help',
            action: 'Learning Resource Clicked',
            label: 'learn_about_usaspending_ai'
        });
        navigate(SMART_ASSIST_ROUTE);
    };

    const handleInputChange = (event) => {
        // manual typing means the text no longer matches the selected prompt
        setActivePrompt(null);
        setInputValue(sanitizeNLInput(event.target.value));
    };
    const handlePromptClick = (label, value) => {
        setActivePrompt(label);
        setInputValue(sanitizeNLInput(value));
    };
    const handleClear = (event) => {
        event.preventDefault();
        setActivePrompt(null);
        setInputValue('');
        Analytics.event({
            category: SMART_ASSIST_QUERY_ANALYTICS.category,
            action: SMART_ASSIST_QUERY_ANALYTICS.cleared,
            label: 'widget'
        });
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const query = inputValue?.trim();
        if (!query) {
            return;
        }
        Analytics.event({
            category: SMART_ASSIST_QUERY_ANALYTICS.category,
            action: SMART_ASSIST_QUERY_ANALYTICS.submitted,
            label: 'widget'
        });
        // The search page's SidebarWrapper picks the query up from the navigation
        // state and runs the request, showing its own loading state.
        // set before navigating so the sidebar renders in its loading state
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

            <form className="hero-smart-assist__input-container" onSubmit={handleSubmit}>
                <div className="hero-smart-assist__clear-container">
                    <label htmlFor="nl-input" className="usa-sr-only">
                        Search government spending using Smart Assist
                    </label>
                    <input
                        maxLength={NL_INPUT_MAX_CHARS}
                        name="smart-assist-input"
                        className="hero-smart-assist__input"
                        type="text"
                        id="nl-input"
                        value={inputValue}
                        onChange={handleInputChange}
                        placeholder="Type a request for award information, or choose from a category below." />
                    {inputValue.length > 0 && (
                        <button
                            type="button"
                            className="clear-button"
                            id="nl-clear-button"
                            aria-label="Clear Input"
                            title="Clear Input"
                            onClick={handleClear}>
                            <Icons.Close alt="" />
                        </button>
                    )}
                </div>
                <button
                    type="submit"
                    aria-label="Search"
                    className="hero-smart-assist__input-button">
                    <img src={SearchIcon} alt="" />
                </button>
            </form>

            <div className="hero-smart-assist__prompt-container">
                <div className="hero-smart-assist__tablet-prompt-wrapper">
                    <span id="nl-prompt-title" className="hero-smart-assist__prompt-title">BUILD A PROMPT AROUND:</span>
                </div>

                <div
                    className="hero-smart-assist__button-container"
                    role="group"
                    aria-labelledby="nl-prompt-title">
                    {PROMPTS.map(({ label, value }) => (
                        <button
                            key={label}
                            type="button"
                            aria-pressed={activePrompt === label}
                            onClick={() => handlePromptClick(label, value)}
                            className={`hero-smart-assist__prompt-button${activePrompt === label ? ' active' : ''}`}>
                            {label}
                        </button>
                    ))}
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
