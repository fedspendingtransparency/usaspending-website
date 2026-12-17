/**
 * accountAwardsTabHelper.js
 */

// the default tab is the first tab with a non-zero count, falling back to the first tab
export const getDefaultTab = (counts = {}, availableTabs = []) => {
    const firstPopulated = availableTabs.find((tab) => counts[tab.internal] > 0);
    const defaultTab = firstPopulated || availableTabs[0];
    return defaultTab?.internal;
};

// use the requested sort if its field exists in the current table, otherwise fall back to the
// table's default sort field
export const getEffectiveSort = (sort, availableFields, defaultField, fieldType) => {
    if (!availableFields || Object.prototype.hasOwnProperty.call(availableFields, sort.field)) {
        return sort;
    }

    return {
        field: defaultField,
        direction: fieldType === 'number' ? 'asc' : 'desc'
    };
};
