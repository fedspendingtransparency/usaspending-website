/**
 *
 * @jest-environment jsdom
 */

import { RESPONSE_TYPE, OPERATION, VARIANT } from '../../../mockData';

import { buildResponseState
} from '../../../../src/js/helpers/search/naturalLanguage/searchResponseHelper';

const { SEARCH, TOOL } = OPERATION;
const { INIT, START, COMPLETE, ERROR } = VARIANT;

const mockData = [
    {
        search_id: '502',
        type: RESPONSE_TYPE.SEARCH_START,
        message: "Thinking..."
    },
    {
        search_id: '502',
        tool_use_id: 1522,
        type: RESPONSE_TYPE.TOOL_START,
        message: 'Selecting Anne Arundel, MD'
    },
    {
        search_id: '502',
        tool_use_id: 1522,
        type: RESPONSE_TYPE.TOOL_COMPLETE
    },
    {
        search_id: '502',
        tool_use_id: 1523,
        type: RESPONSE_TYPE.TOOL_START,
        message: 'Selecting funding over $500,000'
    },
    {
        search_id: '502',
        tool_use_id: 1523,
        type: RESPONSE_TYPE.TOOL_ERROR,
        message: 'Unable to select funding over $500,000'
    },
    {
        search_id: '502',
        tool_use_id: 1524,
        type: RESPONSE_TYPE.TOOL_START,
        message: 'Selecting higher education and public schools'
    },
    {
        search_id: '502',
        tool_use_id: 1524,
        type: RESPONSE_TYPE.TOOL_COMPLETE
    },
    {
        search_id: '502',
        type: RESPONSE_TYPE.SEARCH_COMPLETE,
        message: 'Applying filters based on grants and loans that went to schools',
        result: '123abc456efg'
    }

];

describe('searchResponseHelper', () => {
    describe('buildResponseState (WITH tool complete/error messages)', () => {
        it('should return an object of array items where the icon`s value IS equal to sparkles at least once', () => {
            const testData = [
                ...mockData.slice(0, 2),
                { ...mockData[2], message: 'Success' },
                ...mockData.slice(3, 4),
                { ...mockData[4], message: 'Error' },
                ...mockData.slice(5, 6),
                {}
            ];

            const expectedResult = {
                items: [
                    {
                        searchId: '502',
                        operation: SEARCH,
                        variant: INIT,
                        label: 'Thinking...',
                        icon: ['far', 'circle-check']
                    },
                    {
                        searchId: '502',
                        operation: TOOL,
                        toolId: 1522,
                        variant: COMPLETE,
                        label: 'Selecting Anne Arundel, MD',
                        icon: ['far', 'circle-check']
                    },
                    {
                        searchId: '502',
                        operation: TOOL,
                        toolId: 1523,
                        variant: ERROR,
                        label: 'Error',
                        icon: ['far', 'circle-xmark']
                    },
                    {
                        searchId: '502',
                        operation: TOOL,
                        toolId: 1524,
                        variant: START,
                        label: 'Selecting higher education and public schools',
                        icon: 'sparkles'
                    }
                ]
            };
            expect(buildResponseState(testData)).toStrictEqual(expectedResult);
        });
    });

    describe('buildResponseState (WITHOUT tool complete/error messages)', () => {
        it('should return an object of array items where the icon`s value IS NEVER equal to sparkles', () => {
            const expectedResult = {
                items: [
                    {
                        searchId: '502',
                        operation: SEARCH,
                        variant: INIT,
                        label: 'Thinking...',
                        icon: ['far', 'circle-check']
                    },
                    {
                        searchId: '502',
                        operation: TOOL,
                        toolId: 1522,
                        variant: COMPLETE,
                        label: 'Selecting Anne Arundel, MD',
                        icon: ['far', 'circle-check']
                    },
                    {
                        searchId: '502',
                        operation: TOOL,
                        toolId: 1523,
                        variant: ERROR,
                        label: 'Unable to select funding over $500,000',
                        icon: ['far', 'circle-xmark']
                    },
                    {
                        searchId: '502',
                        operation: TOOL,
                        toolId: 1524,
                        variant: COMPLETE,
                        label: 'Selecting higher education and public schools',
                        icon: ['far', 'circle-check']
                    },
                    {
                        searchId: '502',
                        operation: SEARCH,
                        variant: COMPLETE,
                        label: 'Applying filters based on grants and loans that went to schools',
                        result: '123abc456efg'
                    }
                ] };

            expect(buildResponseState(mockData)).toStrictEqual(expectedResult);
        });
    });

    describe('buildResponseState (out of scope)', () => {
        const result = { header: 'Try one of these instead', suggestions: ['grants in Maryland', 'loans to schools'] };
        const event = { search_id: '502', type: RESPONSE_TYPE.OUT_OF_SCOPE, message: 'Not supported', result };

        it('pulls the header and suggestions from the result block', () => {
            const [item] = buildResponseState([event]).items;
            expect(item.header).toEqual('Try one of these instead');
            expect(item.suggestions).toEqual(['grants in Maryland', 'loans to schools']);
            expect(item.label).toEqual('Not supported');
        });

        it('defaults suggestions to an empty array when the result block has none', () => {
            const [item] = buildResponseState([{ ...event, result: { header: 'Hi' } }]).items;
            expect(item.suggestions).toEqual([]);
        });

        it.each([null, undefined])('handles a %s result block', (nullish) => {
            const [item] = buildResponseState([{ ...event, result: nullish }]).items;
            expect(item.header).toBeUndefined();
            expect(item.suggestions).toEqual([]);
            expect(item).not.toHaveProperty('result');
        });

        it('does not add header or suggestions to other response types', () => {
            const [item] = buildResponseState([mockData[0]]).items;
            expect(item).not.toHaveProperty('header');
            expect(item).not.toHaveProperty('suggestions');
        });
    });
});
