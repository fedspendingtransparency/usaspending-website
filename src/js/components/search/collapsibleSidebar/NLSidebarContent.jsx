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
import NLSidebarMessage, { hasSidebarMessage } from './NLSidebarMessage';
import { OPERATION, VARIANT } from './NLConstants';

const { SEARCH, FALLBACK } = OPERATION;
const { COMPLETE, ERROR, BLOCKED, UNSUPPORTED } = VARIANT;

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
    const COMPLETE_OPERATIONS = new Set([SEARCH, FALLBACK]);
    const FINISHED_VARIANTS = new Set([COMPLETE, ERROR, BLOCKED, UNSUPPORTED]);

    const isResponseComplete = ({ operation, variant }) =>
        COMPLETE_OPERATIONS.has(operation) && FINISHED_VARIANTS.has(variant);

    const responseState = useMemo(
        () => buildResponseState(data),
        [data]
    );

    const isInProgress = responseState.items.length > 0 && Boolean(responseState.items.find(({ variant }) => variant !== BLOCKED));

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
                    <span className="sidebar-heading">Your Search: </span>
                    <p className="sidebar-text semibold">{text}</p>
                    {isInProgress && <span className="sidebar-heading">Progress: </span>}
                    <div className="sidebar-body-row response">
                        {responseState.items.map((item, index) => {
                            const isComplete = isResponseComplete(item);
                            const hasMessage = hasSidebarMessage(item);
                            return (
                                // eslint-disable-next-line react/no-array-index-key
                                <React.Fragment key={`${item.toolId ?? 'search'}-${index}`}>
                                    {isComplete && <span className="sidebar-heading">Results</span>}
                                    {hasMessage ?
                                        (
                                            <NLSidebarMessage {...item} />
                                        ) :
                                        (
                                            <div style={{ marginTop: isComplete ? '4px' : '' }}>
                                                <NLSearchSuggestionsIcon {...item} />
                                            </div>
                                        )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="sidebar-nl-container">
                    <p className="sidebar-text">Describe the award spending you’d like to find, and Smart Assist will make filter selections for you. <button className="sidebar-nl-tutorial-start" onClick={handleStartTutorial}>Begin tutorial</button></p>
                    <div id="animated-tour-step3" className="sidebar-body-row">
                        <span className="sidebar-example">Example Prompts: </span>
                        <NLDefaultHint onClick={hintOnClick} hint={<p>Grants to universities in <span tabIndex={-1} className="hint-user-replace">[state]</span> in fiscal year <span tabIndex={-1} className="hint-user-replace">[YYYY]</span></p>} />
                        <NLDefaultHint onClick={hintOnClick} hint={<p>Department of Defense contracts over <span tabIndex={-1} className="hint-user-replace">[award amount]</span> in <span tabIndex={-1} className="hint-user-replace">[state]</span></p>} />
                        <NLDefaultHint onClick={hintOnClick} hint={<p><span tabIndex={-1} className="hint-user-replace">[Spending category] </span>awards from <span tabIndex={-1} className="hint-user-replace">[agency]</span></p>} />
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
                            placeholder="Type a question about government spending, or choose an example above." />
                        <div className="textarea-char-row">
                            <button type="reset" className={`textarea-reset ${text.length <= 0 && 'text-area-reset-hidden'}`} onClick={reset}>Clear Input</button>
                            <span className="textarea-char-count">{text.length} / {MAX_CHARS}</span>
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
                <span className="sidebar-ai-blurb">This is a new AI feature on USAspending.gov. AI can make mistakes, so be sure to check the results.</span>
            </div>
        </>
    );
};

NLSidebarContent.propTypes = propTypes;
export default NLSidebarContent;
