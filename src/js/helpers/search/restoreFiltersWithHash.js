/**
 * restoreFiltersWithHash.js
 */

import { setResult } from 'redux/actions/search/searchViewActions';
import { restoreHashedFilters } from 'redux/actions/search/searchHashActions';
import { areFiltersSelected } from 'helpers/searchHelper';

// Hands SearchContainer the filter search result to use as the URL hash (none when no filters are
// selected, so an empty search doesn't get a hash), then applies the filters to both the staged and
// applied stores. The result must be set first so it is in place when the filters are restored.
const restoreFiltersWithHash = (dispatch, hash, filters) => {
    dispatch(setResult(areFiltersSelected(filters) ? hash : null));
    dispatch(restoreHashedFilters(filters));
};

export default restoreFiltersWithHash;
