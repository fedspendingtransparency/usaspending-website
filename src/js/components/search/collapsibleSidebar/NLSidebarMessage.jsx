/**
 *
 * NLSidebarMessage.jsx
 * Created by Trey Morgan 11/30/2026
 */

import React, { useId } from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getMessageConfig } from 'helpers/search/collapsiblesidebarHelper';
import NLSidebarSuggestions from './NLSidebarSuggestions';

const propTypes = {
    operation: PropTypes.string,
    variant: PropTypes.string,
    label: PropTypes.string,
    header: PropTypes.string,
    suggestions: PropTypes.arrayOf(PropTypes.string),
    selectedSuggestion: PropTypes.string,
    onSuggestionClick: PropTypes.func
};

const NLSidebarMessage = ({ operation, variant, label, header, suggestions, selectedSuggestion, onSuggestionClick }) => {
    const headerId = useId();
    const config = getMessageConfig({ operation, variant });
    if (!config) return null;

    // with suggestions, skip the message box and show just the header and the selectable queries
    if (suggestions?.length) {
        return (
            <div className="sidebar-suggestions-container">
                {header && <p id={headerId} className="sidebar-suggestions__header">{header}</p>}
                <NLSidebarSuggestions labelledBy={header ? headerId : undefined} suggestions={suggestions} selected={selectedSuggestion} onSelect={onSuggestionClick} />
            </div>
        );
    }

    return (
        <div className={`sidebar-message ${config.className}`}>
            <div className="sidebar-message__header">
                <FontAwesomeIcon icon={config.icon} className="sidebar-message__icon" />
                <span className="sidebar-message__title">{config.title}</span>
            </div>
            <p className="sidebar-message__label">{label}</p>
        </div>
    );
};

NLSidebarMessage.propTypes = propTypes;
export default NLSidebarMessage;
