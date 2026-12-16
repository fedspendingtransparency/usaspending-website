/**
 * @jest-environment jsdom
 */
import searchViewReducer, { initialState } from 'redux/reducers/search/searchViewReducer';

describe('searchViewReducer filter search result', () => {
    it('defaults to null', () => {
        expect(initialState.result).toBeNull();
    });

    it('stores the filter search result', () => {
        const state = searchViewReducer(initialState, { type: 'SET_RESULT', value: 'abc-123' });
        expect(state.result).toEqual('abc-123');
    });

    it('keeps the filter search result when filters are restored', () => {
        const withId = { ...initialState, result: 'abc-123' };
        const state = searchViewReducer(withId, { type: 'RESTORE_HASHED_FILTERS', filters: {} });
        expect(state.result).toEqual('abc-123');
    });

    it('sets the filter search result when restored filters carry one', () => {
        const state = searchViewReducer(initialState, { type: 'RESTORE_HASHED_FILTERS', filters: {}, result: 'abc-123' });
        expect(state.result).toEqual('abc-123');
    });

    it('clears the filter search result when restored filters carry null', () => {
        const withId = { ...initialState, result: 'abc-123' };
        const state = searchViewReducer(withId, { type: 'RESTORE_HASHED_FILTERS', filters: {}, result: null });
        expect(state.result).toBeNull();
    });
});
