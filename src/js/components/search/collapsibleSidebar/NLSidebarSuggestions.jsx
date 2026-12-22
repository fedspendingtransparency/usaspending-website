/**
 * NLSidebarSuggestions.jsx
 * Selectable suggested queries shown with an out of scope Smart Assist response
 **/

import React from 'react';
import PropTypes from 'prop-types';

const propTypes = {
    suggestions: PropTypes.arrayOf(PropTypes.string),
    selected: PropTypes.string,
    onSelect: PropTypes.func,
    // id of the element that introduces the suggestions, used as the list's accessible name
    labelledBy: PropTypes.string
};

const NLSidebarSuggestions = ({ suggestions = [], selected, onSelect, labelledBy }) => {
    if (!suggestions.length) return null;

    // once one is picked it is the only suggestion left on screen, highlighted.
    // The buttons stay mounted (and the picked one stays focusable, via aria-disabled rather than
    // disabled) so keyboard focus isn't dropped to the page when the list changes.
    const visible = selected ? suggestions.filter((suggestion) => suggestion === selected) : suggestions;

    return (
        <ul className="sidebar-suggestions" aria-labelledby={labelledBy}>
            {visible.map((suggestion) => {
                const isSelected = suggestion === selected;
                return (
                    <li key={suggestion}>
                        <button
                            type="button"
                            className={`sidebar-default-hint${isSelected ? ' selected' : ''}`}
                            aria-pressed={isSelected}
                            aria-disabled={selected ? true : undefined}
                            onClick={() => {
                                if (!selected) {
                                    onSelect?.(suggestion);
                                }
                            }}>
                            <span className="sidebar-default-hint__text">{suggestion}</span>
                        </button>
                    </li>
                );
            })}
        </ul>
    );
};

NLSidebarSuggestions.propTypes = propTypes;
export default NLSidebarSuggestions;
