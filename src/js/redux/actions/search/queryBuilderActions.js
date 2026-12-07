// redux/actions/search/queryBuilderActions.js

export const updateQueryStructure = (structure) => ({
    type: 'UPDATE_QUERY_STRUCTURE',
    structure
});

export const addConditionGroup = (parentId, operator) => ({
    type: 'ADD_CONDITION_GROUP',
    parentId,
    operator
});

export const removeConditionGroup = (groupId) => ({
    type: 'REMOVE_CONDITION_GROUP',
    groupId
});

export const moveFilter = (filterId, fromGroupId, toGroupId) => ({
    type: 'MOVE_FILTER',
    filterId,
    fromGroupId,
    toGroupId
});

export const updateGroupOperator = (groupId, operator) => ({
    type: 'UPDATE_GROUP_OPERATOR',
    groupId,
    operator
});

export const removeFilter = (filterId, groupId) => ({
    type: 'REMOVE_FILTER',
    filterId,
    groupId
});

export const addFilterToGroup = (groupId, filter) => ({
    type: 'ADD_FILTER_TO_GROUP',
    groupId,
    filter
});