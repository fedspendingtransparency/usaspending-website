// components/search/queryBuilder/FilterChip.jsx
import React from 'react';
import { useDrag } from 'react-dnd';
import { useDispatch } from 'react-redux';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { removeFilter } from 'redux/actions/search/queryBuilderActions';
import './FilterChip.scss';

const FilterChip = ({ filter, groupId }) => {
    const dispatch = useDispatch();

    const [{ isDragging }, drag] = useDrag({
        type: 'FILTER',
        item: { id: filter.id, groupId },
        collect: (monitor) => ({
            isDragging: monitor.isDragging()
        })
    });

    const handleRemove = () => {
        dispatch(removeFilter(filter.id, groupId));
    };

    const renderFilterValue = () => {
        if (Array.isArray(filter.values)) {
            return filter.values.map((v, i) => (
                <span key={i} className="filter-value">
                    {v.name || v.label || v}
                    {i < filter.values.length - 1 && ', '}
                </span>
            ));
        }
        return filter.values;
    };

    return (
        <div
            ref={drag}
            className={`filter-chip ${isDragging ? 'dragging' : ''}`}>
            <div className="filter-chip__content">
                <span className="filter-chip__label">{filter.label}:</span>
                <span className="filter-chip__values">
                    {renderFilterValue()}
                </span>
            </div>
            <button
                className="filter-chip__remove"
                onClick={handleRemove}
                title="Remove filter">
                <FontAwesomeIcon icon="times" />
            </button>
        </div>
    );
};

export default FilterChip;
