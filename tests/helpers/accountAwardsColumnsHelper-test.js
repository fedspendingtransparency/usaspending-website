/**
 * accountAwardsColumnsHelper-test.js
 */

import { buildAccountColumns } from 'helpers/accountAwardsColumnsHelper';
import { tableTypes, subTypes } from 'dataMapping/search/resultsView/table';

jest.mock('helpers/textMeasurement', () => ({
    measureTableHeader: () => 100
}));

describe('buildAccountColumns', () => {
    const columns = buildAccountColumns();

    it('has an entry for every table and subaward type', () => {
        tableTypes.concat(subTypes).forEach((type) => {
            expect(columns[type.internal].visibleOrder.length).toBeGreaterThan(0);
            expect(Object.keys(columns[type.internal].data)).toEqual(columns[type.internal].visibleOrder);
        });
    });

    it('creates descending columns with a width', () => {
        const first = Object.values(columns.contracts.data)[0];
        expect(first.defaultDirection).toBe('desc');
        expect(first.width).toBeGreaterThan(0);
    });
});
