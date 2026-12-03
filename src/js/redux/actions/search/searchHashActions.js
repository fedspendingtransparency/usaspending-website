/**
 * searchHashActions.js
 * Created by Kevin Li 5/31/17
 */

export const setSearchFilterIsUnfiltered = (state) => ({
    type: 'SET_SEARCH_FILTER_UNFILTERED_BOOL',
    value: state
});

// result is optional: when given (a string or null) it is set in the same update as the filters
export const restoreHashedFilters = (filters, result) => ({
    filters,
    result,
    type: 'RESTORE_HASHED_FILTERS'
});
