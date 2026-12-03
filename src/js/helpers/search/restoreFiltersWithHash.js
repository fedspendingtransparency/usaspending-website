/**
 * restoreFiltersWithHash.js
 */

import { restoreHashedFilters } from 'redux/actions/search/searchHashActions';
import { areFiltersSelected } from 'helpers/searchHelper';

// Applies the filters to both the staged and applied stores and hands SearchContainer the filter search
// result to use as the URL hash (none when no filters are selected, so an empty search doesn't get a hash).
// It is one action so the result and filters are always updated together.
const restoreFiltersWithHash = (dispatch, hash, filters) => {
    dispatch(restoreHashedFilters(filters, areFiltersSelected(filters) ? hash : null));
};

export default restoreFiltersWithHash;
