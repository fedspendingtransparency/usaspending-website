/**
 * @jest-environment jsdom
 */
import searchViewReducer, { initialState } from 'redux/reducers/search/searchViewReducer';

describe('searchViewReducer smartAssistSearchId', () => {
    it('defaults to null', () => {
        expect(initialState.smartAssistSearchId).toBeNull();
    });

    it('stores the Smart Assist search id', () => {
        const state = searchViewReducer(initialState, { type: 'SET_SMART_ASSIST_SEARCH_ID', value: 'abc-123' });
        expect(state.smartAssistSearchId).toEqual('abc-123');
    });

    it('keeps the id when Smart Assist restores filters', () => {
        const withId = { ...initialState, smartAssistSearchId: 'abc-123' };
        const state = searchViewReducer(withId, { type: 'RESTORE_HASHED_FILTERS', filters: {} });
        expect(state.smartAssistSearchId).toEqual('abc-123');
    });

    it.each(['APPLY_STAGED_FILTERS', 'CLEAR_APPLIED_FILTERS'])('clears the id on %s', (type) => {
        const withId = { ...initialState, smartAssistSearchId: 'abc-123' };
        const state = searchViewReducer(withId, { type, filters: {} });
        expect(state.smartAssistSearchId).toBeNull();
    });
});
