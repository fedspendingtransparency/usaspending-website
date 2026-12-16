/**
 *
 * NLSidebarMessage.jsx
 * Created by Trey Morgan 11/30/2026
 */

import React from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getMessageConfig } from 'helpers/search/collapsiblesidebarHelper';

const propTypes = {
    operation: PropTypes.string,
    variant: PropTypes.string,
    label: PropTypes.string
};

const NLSidebarMessage = ({ operation, variant, label }) => {
    const config = getMessageConfig({ operation, variant });
    if (!config) return null;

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
