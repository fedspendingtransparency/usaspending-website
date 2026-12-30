/**
 * @jest-environment jsdom
 */
import {
    appendCellForDataOutsideTree,
    truncateDataForTreemap,
    buildRootRequest,
    parseRootResults,
    parseResults
} from '../../src/js/helpers/explorerHelper';

describe('explorerHelper', () => {
    describe('appendCellForDataOutsideTree', () => {
        it('appends an object to the existing array correctly representing the difference between overall total and the total for the tree', () => {
            const dataForTree = [{ amount: 1 }, { amount: 2 }];
            const dataForTreeWithAppendedCell = appendCellForDataOutsideTree(dataForTree, 10, 'award');
            expect(dataForTreeWithAppendedCell[0].amount).toEqual(7);
            expect(dataForTreeWithAppendedCell[0].name).toEqual('Sum of all Awards after Top 500');
        });
    });
    describe('pluralizeSubdivision', () => {
        it('returns pluralized subdivision string', () => {
            const dataForTree = [{ amount: 1 }, { amount: 2 }];
            const dataForTreeWithAppendedCell = appendCellForDataOutsideTree(dataForTree, 10, 'object_class');
            expect(dataForTreeWithAppendedCell[0].name).toEqual('Sum of all Object Classes after Top 500');
        });
    });
    describe('truncateDataForTreemap', () => {
        it('returns an array of maximum 500 items, sorted on the amount property, with no negative values', () => {
            const dataForTree = new Array(1000).fill().map((item, i) => ({ amount: Math.random(i) }));
            const truncatedData = truncateDataForTreemap(dataForTree);
            const isInDescendingOrder = (
                truncatedData[100].amount > truncatedData[101].amount &&
                truncatedData[50].amount > truncatedData[51].amount &&
                truncatedData[498].amount > truncatedData[499].amount
            );

            expect(isInDescendingOrder).toEqual(true);
            expect(truncatedData.length).toEqual(500);
        });
        it('does not mutate its input', () => {
            const input = [{ amount: 1 }, { amount: 3 }, { amount: 2 }];
            truncateDataForTreemap(input);
            expect(input.map((d) => d.amount)).toEqual([1, 3, 2]);
        });
    });
    describe('buildRootRequest', () => {
        it('builds a root request that sends only fy and period', () => {
            expect(buildRootRequest('agency', '2025', '12')).toEqual({
                requestObj: { within: 'root', subdivision: 'agency' },
                rootLocal: true,
                rewind: false,
                params: { type: 'agency', filters: { fy: '2025', period: '12' } }
            });
        });
    });
    describe('parseRootResults', () => {
        it('wraps results in an Immutable List and is never truncated', () => {
            const parsed = parseRootResults({
                results: [{ id: 1, amount: 5 }],
                end_date: '2025-09-30'
            });
            expect(parsed.data.toJS()).toEqual([{ id: 1, amount: 5 }]);
            expect(parsed.lastUpdate).toBe('2025-09-30');
            expect(parsed.isTruncated).toBe(false);
        });
    });
    describe('parseResults', () => {
        const makeResults = (count) => Array.from({ length: count }, (_, i) => ({
            id: String(i),
            name: `Item ${i}`,
            amount: 1,
            generated_unique_award_id: `CONT_AWD_${i}`
        }));

        it('does not truncate agency results', () => {
            const parsed = parseResults(
                { total: 3, results: makeResults(3), end_date: '2025-09-30' },
                { within: 'agency', subdivision: 'federal_account' }
            );
            expect(parsed.isTruncated).toBe(false);
            expect(parsed.data.size).toBe(3);
            expect(parsed.lastUpdate).toBe('2025-09-30');
        });

        it('swaps award ids for the encoded generated_unique_award_id', () => {
            const parsed = parseResults(
                { total: 1, results: [{ id: 'x', amount: 1, generated_unique_award_id: 'A/B C' }] },
                { subdivision: 'award' }
            );
            expect(parsed.data.get(0).id).toBe(encodeURIComponent('A/B C'));
        });

        it.each(['award', 'recipient'])(
            'truncates %s results over 500 and prepends a "Sum of all" cell',
            (subdivision) => {
                const parsed = parseResults(
                    { total: 1000, results: makeResults(501) },
                    { subdivision }
                );
                expect(parsed.isTruncated).toBe(true);
                // 500 kept + 1 summary cell
                expect(parsed.data.size).toBe(501);
                const summary = parsed.data.find((cell) => cell.id === null);
                expect(summary.amount).toBe(500);
                // sorted descending by amount, so the summary cell comes first
                expect(parsed.data.get(0).amount).toBe(500);
            }
        );

        it('does not truncate exactly 500 award results', () => {
            const parsed = parseResults(
                { total: 500, results: makeResults(500) },
                { subdivision: 'award' }
            );
            expect(parsed.isTruncated).toBe(false);
        });
    });
});
