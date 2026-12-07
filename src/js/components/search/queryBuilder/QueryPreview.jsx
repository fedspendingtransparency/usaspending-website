// components/search/queryBuilder/QueryPreview.jsx

import React from 'react';
import PropTypes from 'prop-types';
import './QueryPreview.scss';

const propTypes = {
    queryStructure: PropTypes.object
};

const QueryPreview = ({ queryStructure }) => {
    const renderCondition = (condition, depth = 0) => {
        if (!condition) return null;

        if (condition.type === 'group') {
            return (
                <div
                    key={condition.id}
                    className="query-preview__group"
                    style={{ marginLeft: `${depth * 20}px` }}>
                    <span className="query-preview__operator">
                        {condition.operator}
                    </span>
                    <div className="query-preview__conditions">
                        {condition.conditions && condition.conditions.map((child) =>
                            renderCondition(child, depth + 1)
                        )}
                    </div>
                </div>
            );
        }

        // Regular filter condition
        return (
            <div
                key={condition.id}
                className="query-preview__filter"
                style={{ marginLeft: `${depth * 20}px` }}>
                <strong>{condition.name || condition.code}:</strong> {condition.value}
            </div>
        );
    };

    if (!queryStructure || !queryStructure.conditions || queryStructure.conditions.length === 0) {
        return (
            <div className="query-preview">
                <h3>Query Preview</h3>
                <div className="query-preview__empty">
                    No filters applied yet. Add filters to build your query.
                </div>
            </div>
        );
    }

    return (
        <div className="query-preview">
            <h3>Query Preview</h3>
            <div className="query-preview__content">
                <div className="query-preview__root">
                    <span className="query-preview__operator">
                        {queryStructure.operator}
                    </span>
                    <div className="query-preview__conditions">
                        {queryStructure.conditions.map((condition) =>
                            renderCondition(condition, 1)
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

QueryPreview.propTypes = propTypes;
export default QueryPreview;