/**
 * searchViewReducer.js
 * Created by Kevin Li 3/30/18
 */

export const initialState = {
    type: 'table',
    mapHasLoaded: false,
    spendingLevel: 'awards',
    smartAssistIsVisible: false,
    smartAssistSearchId: null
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

        case 'SET_SMART_ASSIST_SEARCH_ID':
            return Object.assign({}, state, {
                smartAssistSearchId: action.value
            });

        default:
            return state;
    }
};

export default searchViewReducer;
