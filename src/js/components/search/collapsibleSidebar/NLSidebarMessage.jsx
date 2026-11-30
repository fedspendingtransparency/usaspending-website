import React from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { OPERATION, VARIANT } from './NLConstants';

const { SEARCH, FALLBACK } = OPERATION;
const { BLOCKED, UNSUPPORTED } = VARIANT;

const propTypes = {
    operation: PropTypes.string,
    variant: PropTypes.string,
    label: PropTypes.string
};

const MESSAGE_CONFIG = [
    {
        operation: FALLBACK,
        variant: UNSUPPORTED,
        className: '',
        icon: 'circle-info',
        title: 'Out of scope'
    },
    {
        operation: SEARCH,
        variant: BLOCKED,
        className: 'sidebar-message__error',
        icon: 'circle-exclamation',
        title: `Can't fulfill request`
    }
];

export const hasSidebarMessage = ({ operation, variant }) => MESSAGE_CONFIG
    .some((c) => c.operation === operation && c.variant === variant);

const NLSidebarMessage = ({ operation, variant, label }) => {
    const config = MESSAGE_CONFIG.find((c) => c.operation === operation && c.variant === variant);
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
