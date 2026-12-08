/**
 * NLSearchNotice.jsx
 * Shows how a search that ended without running turned out, under a Results heading: the query review found that
 * Smart Assist cannot search the question (out_of_scope), or content moderation blocked the request (search_blocked).
 */

import React from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const propTypes = {
    title: PropTypes.string.isRequired,
    message: PropTypes.string.isRequired,
    variant: PropTypes.oneOf(['info', 'error'])
};

const NLSearchNotice = ({ title, message, variant = 'info' }) => (
    <div className="nl-search-notice">
        <span className="sidebar-nl-label progress">Results</span>
        <div className="nl-search-notice__section">
            <div className={`nl-search-notice__card nl-search-notice__card--${variant}`} role="status">
                <FontAwesomeIcon className="nl-search-notice__icon" icon={variant === 'error' ? 'exclamation-circle' : 'info-circle'} />
                <div>
                    <p className="nl-search-notice__title">{title}</p>
                    <p className="nl-search-notice__message">{message}</p>
                </div>
            </div>
        </div>
    </div>
);

NLSearchNotice.propTypes = propTypes;
export default NLSearchNotice;
