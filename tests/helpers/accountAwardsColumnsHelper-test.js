/**
 * accountAwardsColumnsHelper-test.js
 */

import { buildAccountColumns, createColumn } from 'helpers/accountAwardsColumnsHelper';
import { tableTypes, subTypes } from 'dataMapping/search/resultsView/table';

jest.mock('helpers/textMeasurement', () => ({
    measureTableHeader: (text) => text.length * 10
}));

describe('buildAccountColumns', () => {
    const columns = buildAccountColumns();

    it('has an entry for every table and subaward type', () => {
        tableTypes.concat(subTypes).forEach((type) => {
            expect(columns[type.internal].visibleOrder.length).toBeGreaterThan(0);
            expect(Object.keys(columns[type.internal].data)).toEqual(columns[type.internal].visibleOrder);
        });
    });

    it('creates descending columns', () => {
        Object.values(columns.contracts.data).forEach((column) => {
            expect(column.defaultDirection).toBe('desc');
        });
    });
});

describe('createColumn', () => {
    it('maps the column definition to the table column shape', () => {
        expect(createColumn({
            title: 'award_id',
            displayName: 'Award ID',
            subtitle: 'sub',
            customWidth: 250,
            background: 'blue',
            right: true
        })).toEqual({
            columnName: 'award_id',
            displayName: 'Award ID',
            subtitle: 'sub',
            width: 250,
            background: 'blue',
            defaultDirection: 'desc',
            right: true
        });
    });

    it('measures the display name when there is no custom width', () => {
        expect(createColumn({ title: 'abc', displayName: 'Award ID' }).width).toBe(80);
    });

    it('falls back to the title for the display name and measurement', () => {
        const column = createColumn({ title: 'Award' });
        expect(column.displayName).toBe('Award');
        expect(column.width).toBe(50);
    });

    it('defaults the optional fields', () => {
        const column = createColumn({ title: 'Award' });
        expect(column.subtitle).toBe('');
        expect(column.background).toBe('');
        expect(column.right).toBe(false);
    });
});
