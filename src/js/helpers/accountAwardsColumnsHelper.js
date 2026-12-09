/**
 * accountAwardsColumnsHelper.js
 */

import { measureTableHeader } from 'helpers/textMeasurement';
import { defaultColumns } from 'dataMapping/search/awardTableColumns';
import { tableTypes, subTypes } from 'dataMapping/search/resultsView/table';

// create an object that integrates with the expected column data structure used by
// the table component
export const createColumn = (col) => {
    // BODGE: Temporarily only allow descending columns
    const direction = 'desc';
    const width = col.customWidth || measureTableHeader(col.displayName || col.title);

    return {
        columnName: col.title,
        displayName: col.displayName || col.title,
        subtitle: col.subtitle || '',
        width,
        background: col.background || '',
        defaultDirection: direction,
        right: col.right || false
    };
};

// in the future, this will be an API call, but for now, read the local data file
// load every possible table column up front, so we don't need to deal with this when
// switching tabs
export const buildAccountColumns = () => tableTypes.concat(subTypes).reduce((cols, type) => {
    const typeColumns = defaultColumns(type.internal);

    return {
        ...cols,
        [type.internal]: {
            visibleOrder: typeColumns.map((data) => data.title),
            data: typeColumns.reduce((parsedCols, data) => ({
                ...parsedCols,
                [data.title]: createColumn(data)
            }), {})
        }
    };
}, {});
