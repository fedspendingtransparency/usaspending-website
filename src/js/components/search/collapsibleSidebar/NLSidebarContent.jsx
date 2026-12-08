/**
 * NLSidebarContent.jsx
 * Created by Nick Torres 8/28/2026
 */

import React, { useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import PropTypes from 'prop-types';
import { hasSidebarMessage, isResponseComplete } from 'helpers/search/collapsiblesidebarHelper';
import NLDefaultHint from './NLDefaultHint';
import NLSearchButton from './NLSearchButton';
import NLFeedback from './NLFeedback';
import NLSearchSuggestionsIcon from '../naturalLanguage/NLSearchSuggestionsIcon';
import { setIsSearchActive } from '../../../redux/actions/sidebar/sidebarActions';
import { buildResponseState } from '../../../helpers/search/naturalLanguage/searchResponseHelper';
import { sanitizeNLInput } from '../../../helpers/search/naturalLanguage/sanitizeNLInput';
import { NL_INPUT_MAX_CHARS, VARIANT } from './NLConstants';
import animatedTour from './NLAnimatedTour';
import Analytics from '../../../helpers/analytics/Analytics';
import NLSidebarMessage from './NLSidebarMessage';
import useFireQueryEvent from '../../../hooks/useFireQueryEvent';

const { BLOCKED } = VARIANT;

const MAX_CHARS = NL_INPUT_MAX_CHARS;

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
    const fireQueryEvent = useFireQueryEvent();

    const responseState = useMemo(
        () => buildResponseState(data),
        [data]
    );

    const isInProgress = responseState.items.some(({ variant }) => variant !== BLOCKED);

    // Split the streamed items so the "Results" heading can be rendered once, outside the loop.
    // Keep the original index so React keys stay stable as the stream grows.
    const indexedItems = responseState.items.map((item, index) => ({ item, index }));
    const progressItems = indexedItems.filter(({ item }) => !isResponseComplete(item));
    const resultItems = indexedItems.filter(({ item }) => isResponseComplete(item));

    const renderItem = ({ item, index }) => {
        const isComplete = isResponseComplete(item);
        return (
            <React.Fragment key={`${item.toolId ?? 'search'}-${index}`}>
                {hasSidebarMessage(item) ?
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
    };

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

    const handleStartNLSearch = () => {
        dispatch(setIsSearchActive(true));
        startNLSearch();
    };

    const handleNewNLSearch = () => {
        dispatch(setIsSearchActive(false));
        if (isNLSearchComplete) {
            Analytics.event({
                category: 'Smart Assist - Refinement',
                action: 'New Search Started',
                label: 'side panel'
            });
        }
    };

    // single submit path shared by the search button and the Enter key
    const submit = () => {
        if (isSearchActive) {
            handleNewNLSearch();
        }
        else if (text.trim()) {
            handleStartNLSearch();
        }
        else {
            return;
        }
        fireQueryEvent();
    };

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

    // Enter submits like the search button; Shift+Enter still inserts a newline
    const handleKeyDown = (e) => {
        if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent?.isComposing) return;
        // keep Enter from inserting a newline, including when the key is held down
        e.preventDefault();
        // never treat Enter as "start a new search"; that is only the button's job while a search is active
        if (e.repeat || isSearchActive) return;
        submit();
    };
    return (
        <>
            {/* eslint-disable-next-line @stylistic/multiline-ternary */}
            { isSearchActive ? (
                <div className="sidebar-nl-container response">
                    <h3 className="sidebar-example">Your Search: </h3>
                    <p className="sidebar-text semibold">{text}</p>
                    {isInProgress && <h3 className="sidebar-example">Progress: </h3>}
                    <div className="sidebar-body-row response">
                        {progressItems.map(renderItem)}
                        {resultItems.length > 0 && <h3 className="sidebar-example">Results</h3>}
                        {resultItems.map(renderItem)}
                    </div>
                </div>
            ) : (
                <div className="sidebar-nl-container">
                    <p className="sidebar-text">Describe the award spending you’d like to find, and Smart Assist will make filter selections for you. <button className="sidebar-nl-tutorial-start" onClick={handleStartTutorial}>Begin tutorial</button></p>
                    <div id="animated-tour-step3" className="sidebar-body-row">
                        <h3 className="sidebar-example">Example Prompts: </h3>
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
                            placeholder="Type a question about government spending, or choose an example above."
                            onKeyDown={handleKeyDown} />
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
            {isSearchActive && isNLSearchComplete && <NLFeedback />}
            <div className="sidebar-body-row">
                <NLSearchButton
                    startNLSearch={submit}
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
