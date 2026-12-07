// components/search/queryBuilder/OperatorDropdown.jsx

import React from 'react';
import PropTypes from 'prop-types';
import './OperatorDropdown.scss';

const propTypes = {
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    options: PropTypes.array,
    disabled: PropTypes.bool
};

const defaultProps = {
    options: ['AND', 'OR', 'NOT'],  // ← Default options
    disabled: false
};

const OperatorDropdown = ({ value, onChange, options, disabled }) => {
    return (
        <select
            className="operator-dropdown"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}>
            {options.map((op) => (
                <option key={op} value={op}>
                    {op}
                </option>
            ))}
        </select>
    );
};

OperatorDropdown.propTypes = propTypes;
OperatorDropdown.defaultProps = defaultProps;  // ← Add default props

export default OperatorDropdown;