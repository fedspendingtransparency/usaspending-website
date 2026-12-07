// components/search/queryBuilder/ConditionGroup.jsx

import React, { useState } from 'react';
import PropTypes from 'prop-types';
import FilterChip from './FilterChip';
import OperatorDropdown from './OperatorDropdown';
import './ConditionGroup.scss';

const propTypes = {
    group: PropTypes.object.isRequired,
    onOperatorChange: PropTypes.func,
    onRemoveGroup: PropTypes.func,
    onAddFilterToGroup: PropTypes.func,
    depth: PropTypes.number
};

const defaultProps = {
    depth: 0
};

const ConditionGroup = ({
    group,
    onOperatorChange,
    onRemoveGroup,
    onAddFilterToGroup,
    depth
}) => {
    const [isDragOver, setIsDragOver] = useState(false);

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
        setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        console.log('📦 Drop event triggered on group:', group.id);

        try {
            // Try to get JSON data first
            const jsonData = e.dataTransfer.getData('application/json');
            if (jsonData) {
                const filter = JSON.parse(jsonData);
                console.log('✅ Dropped filter:', filter);

                if (onAddFilterToGroup) {
                    onAddFilterToGroup(group.id, {
                        ...filter,
                        id: `${filter.id}-${Date.now()}` // Make unique ID
                    });
                }
            } else {
                console.warn('⚠️ No JSON data in drop event');
            }
        } catch (error) {
            console.error('❌ Error handling drop:', error);
        }
    };

    return (
        <div
            className="condition-group"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
                marginLeft: `${depth * 20}px`,
                padding: '15px',
                border: isDragOver ? '3px dashed #2196f3' : '2px solid #dee2e6',
                borderRadius: '4px',
                marginBottom: '10px',
                background: isDragOver ? '#e3f2fd' : '#fff',
                transition: 'all 0.2s',
                minHeight: '100px'  // ← Make sure there's a drop target
            }}>

            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px', gap: '10px', flexWrap: 'wrap' }}>
                {onOperatorChange && (
                    <OperatorDropdown
                        value={group.operator}
                        onChange={onOperatorChange}
                        options={['AND', 'OR', 'NOT']}
                    />
                )}

                {onRemoveGroup && depth > 0 && (
                    <button
                        onClick={onRemoveGroup}
                        style={{
                            padding: '6px 12px',
                            background: '#dc3545',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.875rem'
                        }}>
                        × Remove Group
                    </button>
                )}

                <span style={{
                    fontSize: '0.875rem',
                    color: isDragOver ? '#1976d2' : '#6c757d',
                    fontStyle: 'italic',
                    fontWeight: isDragOver ? '600' : 'normal'
                }}>
                    {isDragOver ? '📥 Drop here!' : '👆 Drop filters here or add nested groups'}
                </span>
            </div>

            <div className="condition-group__conditions">
                {group.conditions && group.conditions.length > 0 ? (
                    group.conditions.map((condition) => {
                        if (condition.type === 'group') {
                            return (
                                <ConditionGroup
                                    key={condition.id}
                                    group={condition}
                                    onOperatorChange={(op) => onOperatorChange && onOperatorChange(condition.id, op)}
                                    onRemoveGroup={() => onRemoveGroup && onRemoveGroup(condition.id)}
                                    onAddFilterToGroup={onAddFilterToGroup}
                                    depth={depth + 1}
                                />
                            );
                        }

                        return (
                            <div
                                key={condition.id}
                                style={{
                                    padding: '8px 12px',
                                    background: '#e3f2fd',
                                    border: '1px solid #2196f3',
                                    borderRadius: '4px',
                                    marginBottom: '8px',
                                    fontSize: '0.875rem',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                <span>
                                    <strong>{condition.name}:</strong> {condition.value}
                                </span>
                                <button
                                    onClick={() => {/* TODO: remove filter */}}
                                    style={{
                                        background: '#dc3545',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '3px',
                                        padding: '4px 8px',
                                        cursor: 'pointer',
                                        fontSize: '0.75rem'
                                    }}>
                                    ×
                                </button>
                            </div>
                        );
                    })
                ) : (
                    <div
                        style={{
                            padding: '30px',
                            textAlign: 'center',
                            color: '#6c757d',
                            background: '#f8f9fa',
                            border: '2px dashed #dee2e6',
                            borderRadius: '4px',
                            fontSize: '0.875rem'
                        }}>
                        {isDragOver ? (
                            <span style={{ color: '#1976d2', fontWeight: '600' }}>
                                📥 Release to drop filter here
                            </span>
                        ) : (
                            <>
                                <div style={{ fontSize: '2rem', marginBottom: '10px' }}>📋</div>
                                <div>Drag filters here from above</div>
                                <div style={{ fontSize: '0.75rem', marginTop: '5px', color: '#adb5bd' }}>
                                    or add nested groups using buttons below
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Add nested group buttons */}

        </div>
    );
};

ConditionGroup.propTypes = propTypes;
ConditionGroup.defaultProps = defaultProps;
export default ConditionGroup;