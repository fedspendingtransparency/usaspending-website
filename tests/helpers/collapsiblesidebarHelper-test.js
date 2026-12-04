/**
 *
 * @jest-environment jsdom
 */

import {
    truncateItemCount,
    sortAlphaNumbersLast
} from '../../src/js/helpers/search/collapsiblesidebarHelper';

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
});
