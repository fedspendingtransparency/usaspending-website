/**
 * explorerHelper.js
 * Created by Kevin Li 8/16/17
 */
import { startCase } from 'lodash-es';
import { List } from 'immutable';

import { apiRequest } from './apiRequest';

export const fetchBreakdown = (params) => apiRequest({
    url: 'v2/spending/',
    method: 'post',
    data: params
});

export const pluralizeSubdivision = (activeSubdivision) => {
    let pluralText;
    if (activeSubdivision === 'program_activity') {
        pluralText = 'Program Activities';
    }
    else if (activeSubdivision === 'object_class') {
        pluralText = 'Object Classes';
    }
    else {
        pluralText = `${startCase(activeSubdivision)}s`;
    }
    return pluralText;
};

/**
 * @param {Array} dataForTree an array of objects from api representing spending explorer tree cells
 * @param {Int} total integer representing total spending amount for selected criteria
 * @param {String} activeSubdivision string indicating the selected activeSubdivision: award/
 *  recipient/etc...
 * @returns {Array} the dataForTree array with new object appended representing total spending data
 * not shown
 */
export const appendCellForDataOutsideTree = (dataForTree, overallTotal, activeSubdivision) => {
    const totalNotShown = overallTotal - dataForTree.reduce((sum, item) => sum + item.amount, 0);
    const subdivisionText = pluralizeSubdivision(activeSubdivision);
    return [{
        id: null,
        link: false,
        code: "N/A",
        type: '',
        name: `Sum of all ${subdivisionText} after Top 500`,
        amount: totalNotShown
    }]
        .concat(dataForTree);
};

// copy before sorting so the caller's array (e.g. React Query's cached response) is not mutated
export const truncateDataForTreemap = (data, limit = 500) => [...data]
    .sort((a, b) => b.amount - a.amount)
    .filter((item) => item.amount >= 0)
    .slice(0, limit);

export const buildRootRequest = (rootType, fy, period) => ({
    requestObj: { within: 'root', subdivision: rootType },
    rootLocal: true,
    rewind: false,
    // at the root level, ignore all filters except for the root (and quarter is never sent)
    params: { type: rootType, filters: { fy, period } }
});

export const parseRootResults = ({ results, end_date: endDate }) => ({
    // save the data as an Immutable object for easy change comparison within the treemap
    data: new List(results),
    lastUpdate: endDate,
    isTruncated: false // root will never be truncated
});

export const parseResults = ({ total, results, end_date: endDate }, request) => {
    let truncated = false;
    let parsedResults = truncateDataForTreemap(results);

    if (request.subdivision === 'award') {
        // link to award page using new human legible id
        parsedResults = parsedResults.map(
            (obj) => ({ ...obj, id: encodeURIComponent(obj.generated_unique_award_id) })
        );
    }

    if (request.subdivision === 'award' || request.subdivision === 'recipient') {
        truncated = results.length > 500;
    }

    if (truncated) {
        parsedResults = appendCellForDataOutsideTree(
            parsedResults, total, request.subdivision
        )
            .sort((a, b) => b.amount - a.amount);
    }

    return {
        data: new List(parsedResults),
        lastUpdate: endDate,
        isTruncated: truncated
    };
};
