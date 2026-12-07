// redux/reducers/search/queryBuilderReducer.js

const initialState = {
    root: {
        id: 'root',
        operator: 'AND',
        conditions: []
    }
};

const queryBuilderReducer = (state = initialState, action) => {
    switch (action.type) {
        case 'UPDATE_QUERY_STRUCTURE':
            return { ...state, root: action.structure };
        
        case 'UPDATE_GROUP_OPERATOR':
            return {
                ...state,
                root: updateGroupRecursive(state.root, action.groupId, (group) => ({
                    ...group,
                    operator: action.operator
                }))
            };
        
        case 'ADD_CONDITION_GROUP': {
            const newGroup = {
                id: `group-${Date.now()}`,
                type: 'group',
                operator: action.operator,
                conditions: []
            };
            
            return {
                ...state,
                root: updateGroupRecursive(state.root, action.parentId, (group) => ({
                    ...group,
                    conditions: [...group.conditions, newGroup]
                }))
            };
        }
        
        case 'REMOVE_CONDITION_GROUP':
            return {
                ...state,
                root: updateGroupRecursive(state.root, 'root', (group) => ({
                    ...group,
                    conditions: group.conditions.filter(c => c.id !== action.groupId)
                }))
            };
        
        case 'REMOVE_FILTER':
            return {
                ...state,
                root: updateGroupRecursive(state.root, action.groupId, (group) => 
                    removeFilterFromGroup(group, action.filterId)
                )
            };
        
        case 'ADD_FILTER_TO_GROUP':
            return {
                ...state,
                root: addFilterToGroupHelper(state.root, action.groupId, action.filter)
            };
        
        case 'MOVE_FILTER': {
            let newRoot = updateGroupRecursive(state.root, action.fromGroupId, (group) => 
                removeFilterFromGroup(group, action.filterId)
            );
            
            const filter = findFilterById(state.root, action.filterId);
            if (filter) {
                newRoot = addFilterToGroupHelper(newRoot, action.toGroupId, filter);
            }
            
            return { ...state, root: newRoot };
        }
        
        default:
            return state;
    }
};

// Helper functions
const updateGroupRecursive = (group, groupId, updater) => {
    if (group.id === groupId) {
        return updater(group);
    }
    
    if (group.conditions) {
        return {
            ...group,
            conditions: group.conditions.map(condition => {
                if (condition.type === 'group') {
                    return updateGroupRecursive(condition, groupId, updater);
                }
                return condition;
            })
        };
    }
    
    return group;
};

const removeFilterFromGroup = (group, filterId) => {
    return {
        ...group,
        conditions: group.conditions.filter(c => c.id !== filterId)
    };
};

const addFilterToGroupHelper = (group, groupId, filter) => {
    if (group.id === groupId) {
        return {
            ...group,
            conditions: [...group.conditions, filter]
        };
    }
    
    if (group.conditions) {
        return {
            ...group,
            conditions: group.conditions.map(condition => {
                if (condition.type === 'group') {
                    return addFilterToGroupHelper(condition, groupId, filter);
                }
                return condition;
            })
        };
    }
    
    return group;
};

const findFilterById = (group, filterId) => {
    for (const condition of group.conditions) {
        if (condition.id === filterId) {
            return condition;
        }
        if (condition.type === 'group') {
            const found = findFilterById(condition, filterId);
            if (found) return found;
        }
    }
    return null;
};

export default queryBuilderReducer;