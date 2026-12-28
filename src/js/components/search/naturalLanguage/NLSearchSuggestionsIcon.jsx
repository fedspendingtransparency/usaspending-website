/**
 *
 * NLSearchSuggestionsIcon.jsx
 * Created by Trey Morgan 7/8/2026
 */

import React from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const propTypes = {
    variant: PropTypes.string,
    label: PropTypes.string,
    icon: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
    description: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    // false renders the label as plain text, without the icon box
    showIcon: PropTypes.bool
};

const NLSearchSuggestionsIcon = ({ variant, label, icon, description = '', showIcon = true }) => (
    <div className={`icon-row icon-row--${variant}
        ${description ? 'icon-row__with-description' : ''}`}>
        {showIcon && (
            <div className={`icon-container icon-container--${variant}`}>
                <FontAwesomeIcon className={`icon icon--${variant}`} icon={icon} />
            </div>
        )}
        <div
            className={`icon-label icon-label--${variant} 
                ${description ? 'icon-label__with-description' : ''}`}>
            <span>{label}</span>
            { description && (
                <span className={`icon-description icon-description--${variant}`}>
                    {description}
                </span>
            )}
        </div>
    </div>
);

NLSearchSuggestionsIcon.propTypes = propTypes;
export default NLSearchSuggestionsIcon;
