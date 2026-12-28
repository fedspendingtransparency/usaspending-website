/**
 * sidebarReducer.js
 * Created by Trey Morgan 8/12/2026
 */

import * as sidebarActions from '../../actions/sidebar/sidebarActions';

export const initialState = {
    sidebarContent: 'filters',
    isSearchActive: false,
    isNLSearchComplete: false,
    isNLSearchError: false,
    nlQuery: ''
};

const sidebarReducer = (state = initialState, action) => {
    switch (action.type) {
        case sidebarActions.SET_SIDEBAR_CONTENT: {
            return { ...state, sidebarContent: action.sidebarContent };
        }
        case sidebarActions.SET_IS_SEARCH_ACTIVE: {
            return { ...state, isSearchActive: action.isSearchActive };
        }
        case sidebarActions.SET_IS_NL_SEARCH_COMPLETE: {
            return { ...state, isNLSearchComplete: action.isNLSearchComplete };
        }
        case sidebarActions.SET_IS_NL_SEARCH_ERROR: {
            return { ...state, isNLSearchError: action.isNLSearchError };
        }
        case sidebarActions.SET_NL_QUERY: {
            return { ...state, nlQuery: action.nlQuery };
        }
        default: return state;
    }
};

export default sidebarReducer;
