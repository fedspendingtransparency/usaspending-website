/**
 * NLSidebarItem.jsx
 * One streamed Smart Assist item: a message (with optional suggestions), or a progress/result line
 **/

import React from 'react';
import PropTypes from 'prop-types';
import { hasSidebarMessage } from 'helpers/search/collapsiblesidebarHelper';
import NLSidebarMessage from './NLSidebarMessage';
import NLSearchSuggestionsIcon from '../naturalLanguage/NLSearchSuggestionsIcon';

const propTypes = {
    item: PropTypes.object.isRequired,
    // result lines are plain text under the "Results:" heading, progress lines keep their icon
    isResult: PropTypes.bool,
    selectedSuggestion: PropTypes.string,
    onSuggestionClick: PropTypes.func
};

const NLSidebarItem = ({ item, isResult = false, selectedSuggestion, onSuggestionClick }) => {
    if (hasSidebarMessage(item)) {
        return (
            <NLSidebarMessage
                {...item}
                selectedSuggestion={selectedSuggestion}
                onSuggestionClick={onSuggestionClick} />
        );
    }

    return (
        <div className={isResult ? 'sidebar-icon-item' : undefined}>
            <NLSearchSuggestionsIcon {...item} showIcon={!isResult} />
        </div>
    );
};

NLSidebarItem.propTypes = propTypes;
export default NLSidebarItem;
