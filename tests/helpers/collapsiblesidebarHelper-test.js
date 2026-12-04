/**
 *
 * @jest-environment jsdom
 */

import {
    truncateItemCount,
    sortAlphaNumbersLast,
    getMessageConfig,
    hasSidebarMessage,
    isResponseComplete
} from '../../src/js/helpers/search/collapsiblesidebarHelper';
import { OPERATION, VARIANT } from '../../src/js/components/search/collapsibleSidebar/NLConstants';

const { SEARCH, TOOL, FALLBACK } = OPERATION;
const { START, COMPLETE, ERROR, INIT, BLOCKED, UNSUPPORTED } = VARIANT;

describe('collapsiblesidebarHelper', () => {
    describe('sortAlphaNumbersLast', () => {
        it('should sort list', () => {
            const mockArray = ['a', 'b', 1, 2, 3, 'c', 4, 'd'];
            const expected = ["a", "b", "c", "d", 1, 2, 3, 4];

            expect(sortAlphaNumbersLast(mockArray)).toStrictEqual(expected);
        });
    });

    describe('truncateItemCount', () => {
        it('should return itemCount as is', () => {
            const itemCount = truncateItemCount(11);
            expect(itemCount).toBe(11);
        });
        it('should return itemCount as condensed to 999+', () => {
            const itemCount = truncateItemCount(1000);
            expect(itemCount).toBe('999+');
        });
    });

    describe('getMessageConfig', () => {
        it('should return the out of scope config for fallback/unsupported', () => {
            expect(getMessageConfig({ operation: FALLBACK, variant: UNSUPPORTED })).toEqual({
                operation: FALLBACK,
                variant: UNSUPPORTED,
                className: '',
                icon: 'circle-info',
                title: 'Out of scope'
            });
        });
        it('should return the error config for search/blocked', () => {
            expect(getMessageConfig({ operation: SEARCH, variant: BLOCKED })).toEqual({
                operation: SEARCH,
                variant: BLOCKED,
                className: 'sidebar-message__error',
                icon: 'circle-exclamation',
                title: `Can't fulfill request`
            });
        });
        it('should return undefined when operation and variant do not match a config', () => {
            expect(getMessageConfig({ operation: SEARCH, variant: UNSUPPORTED })).toBeUndefined();
            expect(getMessageConfig({ operation: FALLBACK, variant: BLOCKED })).toBeUndefined();
        });
    });

    describe('hasSidebarMessage', () => {
        it('should return true for items with a message config', () => {
            expect(hasSidebarMessage({ operation: FALLBACK, variant: UNSUPPORTED })).toBe(true);
            expect(hasSidebarMessage({ operation: SEARCH, variant: BLOCKED })).toBe(true);
        });
        it('should return false for items without a message config', () => {
            expect(hasSidebarMessage({ operation: SEARCH, variant: COMPLETE })).toBe(false);
            expect(hasSidebarMessage({ operation: TOOL, variant: START })).toBe(false);
        });
    });

    describe('isResponseComplete', () => {
        it.each([
            [SEARCH, COMPLETE],
            [SEARCH, ERROR],
            [SEARCH, BLOCKED],
            [SEARCH, UNSUPPORTED],
            [FALLBACK, COMPLETE],
            [FALLBACK, UNSUPPORTED]
        ])('should return true for %s/%s', (operation, variant) => {
            expect(isResponseComplete({ operation, variant })).toBe(true);
        });
        it.each([
            [SEARCH, START],
            [SEARCH, INIT],
            [FALLBACK, START],
            [TOOL, COMPLETE],
            [TOOL, ERROR]
        ])('should return false for %s/%s', (operation, variant) => {
            expect(isResponseComplete({ operation, variant })).toBe(false);
        });
    });
});
