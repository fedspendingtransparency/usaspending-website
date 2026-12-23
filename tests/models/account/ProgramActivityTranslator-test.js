/**
 * ProgramActivityTranslator-test.js
 */

import {
    buildProgramActivityExchange,
    translateFrontendIDToPrimaryKeys
} from 'models/v1/account/queries/queryBuilders/_programActivityTranslator';

const apiActivities = [
    { id: 1, code: '0001', name: 'Alpha' },
    { id: 2, code: '0002', name: 'Beta' },
    { id: 3, code: '0001', name: 'Alpha' }
];

describe('buildProgramActivityExchange', () => {
    it('collapses activities that share a code and name into one option', () => {
        const { options, idMap } = buildProgramActivityExchange(apiActivities);

        expect(options).toEqual([
            { id: 'pa-0', code: '0001', name: 'Alpha' },
            { id: 'pa-1', code: '0002', name: 'Beta' }
        ]);
        expect(idMap).toEqual({ 'pa-0': [1, 3], 'pa-1': [2] });
    });

    it('is deterministic and does not keep state between calls', () => {
        expect(buildProgramActivityExchange(apiActivities))
            .toEqual(buildProgramActivityExchange(apiActivities));
        expect(buildProgramActivityExchange([])).toEqual({ options: [], idMap: {} });
    });
});

describe('translateFrontendIDToPrimaryKeys', () => {
    const idMap = { 'pa-0': [1, 3], 'pa-1': [2] };

    it('expands frontend ids into the API ids they stand for', () => {
        expect(translateFrontendIDToPrimaryKeys(['pa-1', 'pa-0'], idMap)).toEqual([2, 1, 3]);
    });

    it('ignores ids that are not in the map', () => {
        expect(translateFrontendIDToPrimaryKeys(['pa-9'], idMap)).toEqual([]);
        expect(translateFrontendIDToPrimaryKeys(['pa-0'])).toEqual([]);
    });
});
