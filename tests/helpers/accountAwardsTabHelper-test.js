/**
 * accountAwardsTabHelper-test.js
 */

import { getDefaultTab, getEffectiveSort } from 'helpers/accountAwardsTabHelper';

const tabs = [{ internal: 'contracts' }, { internal: 'grants' }, { internal: 'loans' }];

describe('getDefaultTab', () => {
    it('returns the first tab with a non-zero count', () => {
        expect(getDefaultTab({ contracts: 0, grants: 3, loans: 5 }, tabs)).toBe('grants');
    });
    it('falls back to the first tab when all counts are zero or missing', () => {
        expect(getDefaultTab({ contracts: 0, grants: 0, loans: 0 }, tabs)).toBe('contracts');
        expect(getDefaultTab(undefined, tabs)).toBe('contracts');
    });
});

describe('getEffectiveSort', () => {
    const sort = { field: 'Award Amount', direction: 'desc' };

    it('keeps the sort when the field exists in the table', () => {
        expect(getEffectiveSort(sort, { 'Award Amount': {} }, 'Other', 'text')).toBe(sort);
    });
    it('keeps the sort when columns are not loaded yet', () => {
        expect(getEffectiveSort(sort, undefined, 'Other', 'text')).toBe(sort);
    });
    it('falls back to the default field, ascending for numbers', () => {
        expect(getEffectiveSort(sort, { Other: {} }, 'Other', 'number'))
            .toEqual({ field: 'Other', direction: 'asc' });
        expect(getEffectiveSort(sort, { Other: {} }, 'Other', 'text'))
            .toEqual({ field: 'Other', direction: 'desc' });
    });
});
