// components/search/queryBuilder/QueryBuilder.jsx

import React, { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { DndProvider } from 'react-dnd';  // ← Add
import { HTML5Backend } from 'react-dnd-html5-backend';  // ← Add
import { convertQueryBuilderToAPI } from 'helpers/queryBuilderHelper';
import { performBooleanSearch } from 'helpers/searchHelper';

import ConditionGroup from './ConditionGroup';
import QueryPreview from './QueryPreview';
import {
    addConditionGroup,
    updateGroupOperator,
    addFilterToGroup
} from 'redux/actions/search/queryBuilderActions';
import './QueryBuilder.scss';

const propTypes = {
    onSubmit: PropTypes.func.isRequired,
    onReset: PropTypes.func.isRequired
};

const QueryBuilder = ({ onSubmit, onReset }) => {
    const dispatch = useDispatch();
    const queryStructure = useSelector((state) => state.queryBuilder.root);

    // ← GET EXISTING FILTERS FROM REDUX
    const appliedFilters = useSelector((state) => state.appliedFilters.filters);
    const [searchResults, setSearchResults] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    console.log('🔍 Applied Filters:', appliedFilters);
    console.log('🔍 Full Redux State:', useSelector((state) => state));


     const handleSubmit = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            // Convert QueryBuilder structure to API format
            const apiFilters = convertQueryBuilderToAPI(queryStructure, appliedFilters);

            console.log('🚀 Sending to API:', JSON.stringify(apiFilters, null, 2));

            // Call the API
            const response = await performBooleanSearch({
                filters: apiFilters,
                limit: 10 // Start with 10 results for demo
            });

            console.log('✅ API Response:', response.data);

            setSearchResults(response.data);

            // Also call the original onSubmit if needed
            if (onSubmit) {
                onSubmit();
            }
        } catch (err) {
            console.error('❌ API Error:', err);
            setError(err.message || 'Failed to fetch results');
        } finally {
            setIsLoading(false);
        }
    }, [queryStructure, appliedFilters, onSubmit]);

    const handleAddGroup = useCallback((operator) => {
        dispatch(addConditionGroup('root', operator));
    }, [dispatch]);


    const handleReset = useCallback(() => {
        onReset();
    }, [onReset]);

    // ← CONVERT APPLIED FILTERS TO FILTER CHIPS
    const getAvailableFilters = () => {
    const filters = [];

    console.log('🔍 Checking filters:', appliedFilters);

    if (!appliedFilters) {
        return filters;
    }

    // Helper to convert Immutable to JS
    const toJS = (value) => {
        if (!value) return value;
        if (value.toJS) return value.toJS();
        if (value.toArray) return value.toArray();
        return value;
    };

    // Time Period - Fiscal Year (Set)
    if (appliedFilters.timePeriodFY && appliedFilters.timePeriodFY.size > 0) {
        const years = toJS(appliedFilters.timePeriodFY);
        filters.push({
            id: 'time-period-fy',
            type: 'filter',
            name: 'Fiscal Year',
            value: Array.isArray(years) ? years.join(', ') : years.toString(),
            code: 'timePeriodFY',
            data: years
        });
    }

    // Time Period - Date Range (Set)
    if (appliedFilters.time_period && appliedFilters.time_period.size > 0) {
        const periods = toJS(appliedFilters.time_period);
        filters.push({
            id: 'time-period-range',
            type: 'filter',
            name: 'Date Range',
            value: Array.isArray(periods) ?
                periods.map(p => `${p.start_date} to ${p.end_date}`).join(', ') :
                'Date range selected',
            code: 'time_period',
            data: periods
        });
    }

    // Award Type (Set)
    if (appliedFilters.awardType && appliedFilters.awardType.size > 0) {
        const types = toJS(appliedFilters.awardType);
        filters.push({
            id: 'award-type',
            type: 'filter',
            name: 'Award Type',
            value: Array.isArray(types) ? types.join(', ') : `${appliedFilters.awardType.size} selected`,
            code: 'awardType',
            data: types
        });
    }

    // Keyword (OrderedMap)
    if (appliedFilters.keyword && appliedFilters.keyword.size > 0) {
        const keywords = toJS(appliedFilters.keyword);
        const keywordValues = Object.values(keywords || {});
        if (keywordValues.length > 0) {
            filters.push({
                id: 'keyword',
                type: 'filter',
                name: 'Keyword',
                value: keywordValues.join(', '),
                code: 'keyword',
                data: keywords
            });
        }
    }

    // Funding Agencies (Set)
    if (appliedFilters.selectedFundingAgencies && appliedFilters.selectedFundingAgencies.size > 0) {
        const agencies = toJS(appliedFilters.selectedFundingAgencies);
        filters.push({
            id: 'funding-agencies',
            type: 'filter',
            name: 'Funding Agencies',
            value: `${appliedFilters.selectedFundingAgencies.size} selected`,
            code: 'selectedFundingAgencies',
            data: agencies
        });
    }

    // Awarding Agencies (Set)
    if (appliedFilters.selectedAwardingAgencies && appliedFilters.selectedAwardingAgencies.size > 0) {
        const agencies = toJS(appliedFilters.selectedAwardingAgencies);
        filters.push({
            id: 'awarding-agencies',
            type: 'filter',
            name: 'Awarding Agencies',
            value: `${appliedFilters.selectedAwardingAgencies.size} selected`,
            code: 'selectedAwardingAgencies',
            data: agencies
        });
    }

    // Recipients (Set)
    if (appliedFilters.selectedRecipients && appliedFilters.selectedRecipients.size > 0) {
        const recipients = toJS(appliedFilters.selectedRecipients);
        filters.push({
            id: 'recipients',
            type: 'filter',
            name: 'Recipients',
            value: `${appliedFilters.selectedRecipients.size} selected`,
            code: 'selectedRecipients',
            data: recipients
        });
    }

    // Award Amounts (Set)
    if (appliedFilters.awardAmounts && appliedFilters.awardAmounts.size > 0) {
        const amounts = toJS(appliedFilters.awardAmounts);
        filters.push({
            id: 'award-amounts',
            type: 'filter',
            name: 'Award Amount',
            value: Array.isArray(amounts) ?
                amounts.map(a => `$${(a.min || 0).toLocaleString()} - $${(a.max || 0).toLocaleString()}`).join(', ') :
                `${appliedFilters.awardAmounts.size} ranges`,
            code: 'awardAmounts',
            data: amounts
        });
    }

    // Award IDs (Set)
    if (appliedFilters.selectedAwardIDs && appliedFilters.selectedAwardIDs.size > 0) {
        filters.push({
            id: 'award-ids',
            type: 'filter',
            name: 'Award IDs',
            value: `${appliedFilters.selectedAwardIDs.size} selected`,
            code: 'selectedAwardIDs',
            data: toJS(appliedFilters.selectedAwardIDs)
        });
    }

    // NAICS (Set)
    if (appliedFilters.naicsCodes && appliedFilters.naicsCodes.size > 0) {
        filters.push({
            id: 'naics',
            type: 'filter',
            name: 'NAICS Codes',
            value: `${appliedFilters.naicsCodes.size} selected`,
            code: 'naicsCodes',
            data: toJS(appliedFilters.naicsCodes)
        });
    }

    // PSC (Set)
    if (appliedFilters.pscCodes && appliedFilters.pscCodes.size > 0) {
        filters.push({
            id: 'psc',
            type: 'filter',
            name: 'PSC Codes',
            value: `${appliedFilters.pscCodes.size} selected`,
            code: 'pscCodes',
            data: toJS(appliedFilters.pscCodes)
        });
    }

    // Locations (Set)
    if (appliedFilters.selectedLocations && appliedFilters.selectedLocations.size > 0) {
        filters.push({
            id: 'locations',
            type: 'filter',
            name: 'Locations',
            value: `${appliedFilters.selectedLocations.size} selected`,
            code: 'selectedLocations',
            data: toJS(appliedFilters.selectedLocations)
        });
    }

    // CFDA (Set)
    if (appliedFilters.selectedCFDA && appliedFilters.selectedCFDA.size > 0) {
        filters.push({
            id: 'cfda',
            type: 'filter',
            name: 'CFDA Programs',
            value: `${appliedFilters.selectedCFDA.size} selected`,
            code: 'selectedCFDA',
            data: toJS(appliedFilters.selectedCFDA)
        });
    }

    // Treasury Account (Set)
    if (appliedFilters.tasCodes && appliedFilters.tasCodes.size > 0) {
        filters.push({
            id: 'tas',
            type: 'filter',
            name: 'Treasury Accounts',
            value: `${appliedFilters.tasCodes.size} selected`,
            code: 'tasCodes',
            data: toJS(appliedFilters.tasCodes)
        });
    }

    console.log('✅ Found filters:', filters);
    return filters;
};


    const availableFilters = getAvailableFilters();

    // ← ADD FILTER TO A GROUP
    const handleAddFilterToGroup = (groupId, filter) => {
        dispatch(addFilterToGroup(groupId, filter));
    };

    // Button styles
    const baseButtonStyle = {
        padding: '10px 20px',
        fontSize: '14px',
        fontWeight: '600',
        border: '2px solid',
        borderRadius: '4px',
        cursor: 'pointer',
        marginRight: '10px',
        background: '#fff'
    };

    return (
        <DndProvider backend={HTML5Backend}>
        <div className="query-builder" style={{ padding: '20px', background: '#fff', border: '1px solid #ddd', marginBottom: '20px', borderRadius: '4px' }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '20px',
                paddingBottom: '15px',
                borderBottom: '2px solid #e9ecef'
            }}>
                <h2 style={{margin: 0}}>Query Builder</h2>
                <div>
                    <button
                        onClick={handleSubmit}
                        disabled={isLoading}
                        style={{
                            padding: '10px 24px',
                            background: isLoading ? '#ccc' : '#0071bc',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            marginRight: '10px',
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            fontWeight: '600'
                        }}>
                        {isLoading ? '⏳ Loading...' : '🚀 Execute Query'}
                    </button>
                    <button onClick={handleReset} style={{ /* ... */}}>
                        Reset
                    </button>
                </div>
            </div>

            {/* ← SHOW AVAILABLE FILTERS */}
            {availableFilters.length > 0 ? (
                <div style={{
                    marginBottom: '20px',
                    padding: '15px',
                    background: '#e3f2fd',
                    borderRadius: '4px',
                    border: '2px solid #2196f3'
                }}>
                    <h3 style={{margin: '0 0 10px 0', fontSize: '1rem', color: '#1976d2'}}>
                        📋 Available Filters ({availableFilters.length})
                    </h3>
                    <div style={{display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '10px'}}>
                        {availableFilters.map((filter) => (
                            <div
                                key={filter.id}
                                draggable={true}
                                onDragStart={(e) => {
                                    console.log('🎯 Drag started:', filter.name);
                                    e.dataTransfer.effectAllowed = 'copy';
                                    e.dataTransfer.setData('application/json', JSON.stringify(filter));
                                    e.dataTransfer.setData('text/plain', filter.name);
                    }}
                    style={{
                        padding: '8px 12px',
                        background: '#fff',
                        border: '2px solid #2196f3',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                        cursor: 'grab',
                        transition: 'all 0.2s',
                        userSelect: 'none'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#2196f3';
                        e.currentTarget.style.color = '#fff';
                        e.currentTarget.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#fff';
                        e.currentTarget.style.color = '#000';
                        e.currentTarget.style.transform = 'scale(1)';
                    }}>
                    <strong>{filter.name}:</strong> {filter.value}
                </div>
            ))}
        </div>
        <div style={{ padding: '10px', background: '#fff3cd', border: '1px solid #ffc107', borderRadius: '4px', fontSize: '0.875rem' }}>
            <strong>💡 How to use:</strong>
            <ol style={{ margin: '5px 0 0 0', paddingLeft: '20px' }}>
                <li>Click "Add Group" below to create AND/OR/NOT groups</li>
                <li><strong>Drag a filter chip above</strong> and drop it into a group box</li>
                <li>Organize filters with boolean logic</li>
                <li>Click "Apply Filters" to execute the query</li>
            </ol>
        </div>
    </div>
) : (
    <div style={{ marginBottom: '20px', padding: '20px', background: '#fff3cd', border: '2px solid #ffc107', borderRadius: '4px' }}>
        <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem', color: '#856404' }}>
            ⚠️ No Filters Applied Yet
        </h3>
        <p style={{ margin: 0, fontSize: '0.875rem', color: '#856404' }}>
            Use the filter sidebar on the left to apply some filters first (Time Period, Award Type, Agencies, etc.),
            then they will appear here and you can organize them into AND/OR/NOT groups.
        </p>
    </div>
)}



            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '4px' }}>
                <button
                    onClick={() => handleAddGroup('AND')}
                    style={{ ...baseButtonStyle, borderColor: '#28a745', color: '#28a745' }}>
                    + Add AND Group
                </button>
                <button
                    onClick={() => handleAddGroup('OR')}
                    style={{ ...baseButtonStyle, borderColor: '#ffc107', color: '#856404' }}>
                    + Add OR Group
                </button>
                <button
                    onClick={() => handleAddGroup('NOT')}
                    style={{ ...baseButtonStyle, borderColor: '#dc3545', color: '#dc3545' }}>
                    + Add NOT Group
                </button>
            </div>

            <div className="query-builder__content">
                {queryStructure.conditions.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center', background: '#f8f9fa', border: '2px dashed #dee2e6', borderRadius: '4px', color: '#6c757d' }}>
                        {availableFilters.length > 0 ? (
                            <>
                                <p style={{ margin: '0 0 10px 0', fontSize: '1.1rem' }}>
                                    👆 Drag filters from above into groups
                                </p>
                                <p style={{ margin: 0, fontSize: '0.9rem' }}>
                                    Or click "Add Group" buttons to create AND/OR/NOT logic groups
                                </p>
                            </>
                        ) : (
                            <p style={{ margin: 0 }}>
                                No filters applied yet. Apply some filters from the sidebar first.
                            </p>
                        )}
                    </div>
                ) : (
                    <>
                        <ConditionGroup
                            group={queryStructure}
                            onOperatorChange={(op) => dispatch(updateGroupOperator('root', op))}
                            onAddFilterToGroup={handleAddFilterToGroup}
                        />
                        <QueryPreview queryStructure={queryStructure} />
                    </>
                )}
            </div>
        </div>
             {error && (
                    <div style={{
                        padding: '15px',
                        background: '#f8d7da',
                        border: '1px solid #f5c6cb',
                        borderRadius: '4px',
                        color: '#721c24',
                        marginBottom: '20px'
                    }}>
                        <strong>❌ Error:</strong> {error}
                    </div>
                )}

                {searchResults && (
                    <div style={{
                        padding: '20px',
                        background: '#d4edda',
                        border: '2px solid #28a745',
                        borderRadius: '4px',
                        marginBottom: '20px'
                    }}>
                        <h3 style={{ margin: '0 0 15px 0', color: '#155724' }}>
                            ✅ Query Results ({searchResults.results?.length || 0} awards)
                        </h3>

                        {/* Show API Request */}
                        <details style={{ marginBottom: '15px' }}>
                            <summary style={{ cursor: 'pointer', fontWeight: '600', color: '#155724' }}>
                                📋 View API Request
                            </summary>
                            <pre style={{
                                background: '#fff',
                                padding: '10px',
                                borderRadius: '4px',
                                overflow: 'auto',
                                fontSize: '0.875rem',
                                marginTop: '10px'
                            }}>
                                {JSON.stringify({
                                    url: '/api/v2/search/spending_by_award/',
                                    method: 'POST',
                                    body: {
                                        filters: convertQueryBuilderToAPI(queryStructure, appliedFilters)
                                    }
                                }, null, 2)}
                            </pre>
                        </details>

                        {/* Show Results Table */}
                        {searchResults.results && searchResults.results.length > 0 && (
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{
                                    width: '100%',
                                    background: '#fff',
                                    borderCollapse: 'collapse',
                                    fontSize: '0.875rem'
                                }}>
                                    <thead>
                                        <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>Award ID</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>Recipient</th>
                                            <th style={{ padding: '10px', textAlign: 'right' }}>Amount</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>Type</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>Agency</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {searchResults.results.slice(0, 10).map((award, idx) => (
                                            <tr key={idx} style={{ borderBottom: '1px solid #dee2e6' }}>
                                                <td style={{ padding: '10px' }}>{award['Award ID']}</td>
                                                <td style={{ padding: '10px' }}>{award['Recipient Name']}</td>
                                                <td style={{ padding: '10px', textAlign: 'right' }}>
                                                    ${(award['Award Amount'] || 0).toLocaleString()}
                                                </td>
                                                <td style={{ padding: '10px' }}>{award['Award Type']}</td>
                                                <td style={{ padding: '10px' }}>{award['Awarding Agency']}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div style={{ marginTop: '15px', fontSize: '0.875rem', color: '#155724' }}>
                            <strong>Total Results:</strong> {searchResults.page_metadata?.total || 0} awards
                        </div>
                    </div>
                )}
            </DndProvider>
    );
};

QueryBuilder.propTypes = propTypes;
export default QueryBuilder;