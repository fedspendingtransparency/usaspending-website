/**
 * NLSidebarContent.jsx
 * Created by Nick Torres 8/28/2026
 */

import React, { useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import PropTypes from 'prop-types';
import NLDefaultHint from './NLDefaultHint';
import NLSearchButton from './NLSearchButton';
import NLSearchSuggestionsIcon from '../naturalLanguage/NLSearchSuggestionsIcon';
import { setIsSearchActive } from '../../../redux/actions/sidebar/sidebarActions';
import { buildResponseState } from '../../../helpers/search/naturalLanguage/searchResponseHelper';
import { sanitizeNLInput } from '../../../helpers/search/naturalLanguage/sanitizeNLInput';
import { NL_INPUT_MAX_CHARS } from './NLConstants';
import animatedTour from './NLAnimatedTour';
import Analytics from '../../../helpers/analytics/Analytics';

const propTypes = {
    hintOnClick: PropTypes.func,
    text: PropTypes.string,
    setText: PropTypes.func,
    startNLSearch: PropTypes.func,
    data: PropTypes.array,
    cancelQuery: PropTypes.func
};

const NLSidebarContent = ({
    hintOnClick,
    text,
    setText,
    startNLSearch,
    data,
    cancelQuery
}) => {
    const isSearchActive = useSelector((state) => state.sidebar.isSearchActive);
    const isNLSearchComplete = useSelector((state) => state.sidebar.isNLSearchComplete);

    const dispatch = useDispatch();

    const MAX_CHARS = NL_INPUT_MAX_CHARS;
    const responseState = useMemo(
        () => buildResponseState(data),
        [data]
    );

    const reset = () => {
        setText('');
        Analytics.event({
            category: 'Smart Assist - Query',
            action: 'Input Cleared',
            label: 'side panel'
        });
    };
    let searchClass = 'default-search';
    let btnText = 'Search';
    let icon = '../../../../img/magnifying-glass-white.svg';

    if (isSearchActive) {
        if (isNLSearchComplete) {
            searchClass += ' complete';
            btnText = 'Start a new search';
        }
        else {
            searchClass += ' loading';
            btnText = 'Working...';
        }
    }
    else if (text.length === 0) {
        searchClass += ' disabled';
        icon = '../../../../img/magnifying-glass-disabled.svg';
    }

    const handleStartNLSearch = (target) => {
        dispatch(setIsSearchActive(true));
        startNLSearch(target);
    };

    const handleNewNLSearch = () => {
        dispatch(setIsSearchActive(false));
    };

    const handleNLSearch = isSearchActive ? handleNewNLSearch : handleStartNLSearch;

    const handleNLCancel = () => {
        dispatch(setIsSearchActive(false));
        if (cancelQuery) {
            cancelQuery();
            Analytics.event({
                category: 'Smart Assist - Query',
                action: 'Query Cancelled',
                label: 'side panel'
            });
        }
    };

    const handleInput = (event) => {
        setText(sanitizeNLInput(event.target.value).slice(0, MAX_CHARS));
    };

    const handleStartTutorial = () => {
        animatedTour.drive();
    };
    return (
        <>
            {/* eslint-disable-next-line @stylistic/multiline-ternary */}
            { isSearchActive ? (
                <div className="sidebar-nl-container response">
                    <p className="sidebar-text semibold">{text}</p>
                    <div className="sidebar-body-row response">
                        {responseState.items.map((item, index) => (
                            // eslint-disable-next-line react/no-array-index-key
                            <div key={`${item.toolId ?? 'search'}-${index}`}>
                                <NLSearchSuggestionsIcon {...item} />
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="sidebar-nl-container">
                    <p className="sidebar-text">
                        Describe the award spending you&#39;d like to find, and Smart Assist will make filter selections for you.
                        {' '}
                        <button className="sidebar-nl-tutorial-start" onClick={handleStartTutorial}>Begin tutorial</button>
                    </p>
                    <div id="animated-tour-step3" className="sidebar-body-row">
                        <span className="sidebar-example">Example Prompts: </span>
                        <NLDefaultHint
                            onClick={hintOnClick}
                            hint={(<p>Grants to universities in Texas in fiscal year 2024</p>)} />
                        <NLDefaultHint
                            onClick={hintOnClick}
                            hint={(<p>Department of Defense contracts over $10,000,000 in Virginia</p>
                            )} />
                        <NLDefaultHint
                            onClick={hintOnClick}
                            hint={<p>Climate research awards from the Department of Energy</p>} />
                    </div>
                    <div className="sidebar-body-row">
                        <textarea
                            onChange={handleInput}
                            id="animated-tour-step2"
                            name="smart-assist-input"
                            spellCheck
                            className="sidebar-textarea"
                            maxLength={MAX_CHARS}
                            value={text}
                            rows="3"
                            cols="50"
                            placeholder="Begin typing, or choose and example above." />
                        <div className="textarea-char-row">
                            <button
                                type="reset"
                                className={`textarea-reset ${text.length <= 0 && 'text-area-reset-hidden'}`}
                                onClick={reset}>
                                Clear Input
                            </button>
                            <span className="textarea-char-count">
                                {text.length} / {MAX_CHARS}
                            </span>
                        </div>
                    </div>
                </div>
            )}
            {isSearchActive && !isNLSearchComplete && (
                <div className="sidebar-body-row">
                    <button className="natural-language-stop" onClick={handleNLCancel}>
                        Stop generating
                    </button>
                </div>
            )}
            <div className="sidebar-body-row">
                <NLSearchButton
                    startNLSearch={handleNLSearch}
                    text={btnText}
                    icon={icon}
                    classname={searchClass}
                    loadingState={isSearchActive && !isNLSearchComplete} />
            </div>
            <div className="sidebar-body-row">
                <span className="sidebar-ai-blurb">
                    Smart Assist is a feature that utilizes a large language model (LLM).
                    LLMs can make mistakes, so be sure to check the results.
                </span>
            </div>
        </>
    );
};

NLSidebarContent.propTypes = propTypes;
export default NLSidebarContent;
