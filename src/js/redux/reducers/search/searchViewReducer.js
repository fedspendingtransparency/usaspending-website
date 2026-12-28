/**
 * searchViewReducer.js
 * Created by Kevin Li 3/30/18
 */

export const initialState = {
    type: 'table',
    mapHasLoaded: false,
    spendingLevel: 'awards',
    smartAssistIsVisible: false,
    result: null
};

const searchViewReducer = (state = initialState, action) => {
    switch (action.type) {
        case 'SET_SEARCH_VIEW_TYPE':
            return Object.assign({}, state, {
                type: action.value
            });

        case 'SET_MAP_HAS_LOADED':
            return Object.assign({}, state, {
                mapHasLoaded: action.value
            });

        case 'SET_SPENDING_LEVEL':
            return Object.assign({}, state, {
                spendingLevel: action.value
            });

        case 'SET_SMART_ASSIST_IS_VISIBLE':
            return Object.assign({}, state, {
                smartAssistIsVisible: action.value
            });

        case 'SET_RESULT':
            return Object.assign({}, state, {
                result: action.value
            });

        case 'RESTORE_HASHED_FILTERS':
            // only restores that carry a result change it; the rest leave it alone
            if (action.result === undefined) {
                return state;
            }
            return Object.assign({}, state, {
                result: action.result
            });

        default:
            return state;
    }
};

export default searchViewReducer;
