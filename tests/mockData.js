import React from "react";
export const encodedAwardId = encodeURIComponent('123/456');
export const decodedAwardId = decodeURIComponent(encodedAwardId);

export const RESPONSE_TYPE = {
    SEARCH_START: 'search_start',
    SEARCH_COMPLETE: 'search_complete',
    SEARCH_ERROR: 'search_error',
    SEARCH_BLOCKED: 'search_blocked',
    TOOL_START: 'tool_start',
    TOOL_COMPLETE: 'tool_complete',
    TOOL_ERROR: 'tool_error',
    OUT_OF_SCOPE: 'out_of_scope'
};

export const OPERATION = {
    SEARCH: 'search',
    TOOL: 'tool',
    FALLBACK: 'fallback'
};

export const VARIANT = {
    INIT: 'initialize',
    START: 'start',
    COMPLETE: 'complete',
    ERROR: 'error',
    BLOCKED: 'blocked',
    UNSUPPORTED: 'unsupported'
};

export const mockGlossary = {
    data: {
        page_metadata: {
            page: 1,
            count: 132,
            next: null,
            previous: null,
            hasNext: false,
            hasPrevious: false
        },
        results: [
            {
                term: "Acquisition of Assets",
                slug: "acquisition-of-assets",
                data_act_term: "Acquisition of Assets",
                plain: "This major object class includes an agency’s procurement of assets, including those that have lost value (depreciated). Some examples of assets, according to this definition, include equipment, land, physical structures, investments, and loans.",
                official: "This major object class covers object classes 31.0 through 33.0. Include\ncapitalized (depreciated) assets and non-capitalized assets. This includes:\n31.0 Equipment\n32.0 Land and structures\n33.0 Investments and loans\n\nEach specific object class is defined in OMB Circular A-11 Section 83.6.",
                resources: "Learn More: [Circular No. A-11](https://www.whitehouse.gov/sites/whitehouse.gov/files/omb/assets/a11_current_year/a11_2017.pdf)"
            }
        ]
    }
};

export const mockComboBox = [
    { value: "apple", text: "Apple" },
    { value: "apricot", text: "Apricot" },
    { value: "avocado", text: "Avocado" },
    { value: "banana", text: "Banana" },
    { value: "blackberry", text: "Blackberry" },
    { value: "blood-orange", text: "Blood orange" },
    { value: "blueberry", text: "Blueberry" },
    { value: "boysenberry", text: "Boysenberry" },
    { value: "breadfruit", text: "Breadfruit" },
    { value: "buddhas-hand-citron", text: "Buddha's hand citron" },
    { value: "cantaloupe", text: "Cantaloupe" },
    { value: "clementine", text: "Clementine" },
    { value: "crab-apple", text: "Crab apple" },
    { value: "currant", text: "Currant" },
    { value: "cherry", text: "Cherry" },
    { value: "custard-apple", text: "Custard apple" },
    { value: "coconut", text: "Coconut" },
    { value: "cranberry", text: "Cranberry" },
    { value: "date", text: "Date" },
    { value: "dragonfruit", text: "Dragonfruit" },
    { value: "durian", text: "Durian" },
    { value: "elderberry", text: "Elderberry" },
    { value: "fig", text: "Fig" },
    { value: "gooseberry", text: "Gooseberry" },
    { value: "grape", text: "Grape" },
    { value: "grapefruit", text: "Grapefruit" },
    { value: "guava", text: "Guava" },
    { value: "honeydew-melon", text: "Honeydew melon" },
    { value: "jackfruit", text: "Jackfruit" },
    { value: "kiwifruit", text: "Kiwifruit" },
    { value: "kumquat", text: "Kumquat" },
    { value: "lemon", text: "Lemon" },
    { value: "lime", text: "Lime" },
    { value: "lychee", text: "Lychee" },
    { value: "mandarine", text: "Mandarine" },
    { value: "mango", text: "Mango" },
    { value: "mangosteen", text: "Mangosteen" },
    { value: "marionberry", text: "Marionberry" },
    { value: "nectarine", text: "Nectarine" },
    { value: "orange", text: "Orange" },
    { value: "papaya", text: "Papaya" },
    { value: "passionfruit", text: "Passionfruit" },
    { value: "peach", text: "Peach" },
    { value: "pear", text: "Pear" },
    { value: "persimmon", text: "Persimmon" },
    { value: "plantain", text: "Plantain" },
    { value: "plum", text: "Plum" },
    { value: "pineapple", text: "Pineapple" },
    { value: "pluot", text: "Pluot" },
    { value: "pomegranate", text: "Pomegranate" },
    { value: "pomelo", text: "Pomelo" },
    { value: "quince", text: "Quince" },
    { value: "raspberry", text: "Raspberry" },
    { value: "rambutan", text: "Rambutan" },
    { value: "soursop", text: "Soursop" },
    { value: "starfruit", text: "Starfruit" },
    { value: "strawberry", text: "Strawberry" },
    { value: "tamarind", text: "Tamarind" },
    { value: "tangelo", text: "Tangelo" },
    { value: "tangerine", text: "Tangerine" },
    { value: "ugli-fruit", text: "Ugli fruit" },
    { value: "watermelon", text: "Watermelon" },
    { value: "white-current", text: "White currant" },
    { value: "yuzu", text: "Yuzu" }
];

const { SEARCH, TOOL, FALLBACK } = OPERATION;
const { INIT, START, COMPLETE, ERROR, BLOCKED, UNSUPPORTED } = VARIANT;

const responseLookup = {
    [RESPONSE_TYPE.SEARCH_START]: {
        operation: SEARCH,
        variant: INIT,
        icon: ['far', 'circle-check']
    },

    [RESPONSE_TYPE.SEARCH_COMPLETE]: {
        operation: SEARCH,
        variant: COMPLETE
    },

    [RESPONSE_TYPE.SEARCH_ERROR]: {
        operation: SEARCH,
        variant: ERROR,
        icon: ['far', 'circle-xmark']
    },

    [RESPONSE_TYPE.SEARCH_BLOCKED]: {
        operation: SEARCH,
        variant: BLOCKED
    },

    [RESPONSE_TYPE.TOOL_START]: {
        operation: TOOL,
        variant: START,
        icon: 'sparkles'
    },

    [RESPONSE_TYPE.TOOL_COMPLETE]: {
        operation: TOOL,
        variant: COMPLETE,
        icon: ['far', 'circle-check']
    },

    [RESPONSE_TYPE.TOOL_ERROR]: {
        operation: TOOL,
        variant: ERROR,
        icon: ['far', 'circle-xmark']
    },

    [RESPONSE_TYPE.OUT_OF_SCOPE]: {
        operation: FALLBACK,
        variant: UNSUPPORTED
    }
};

export const buildSearchTestState = (data = []) => {
    const state = {
        items: []
    };

    data.forEach((event) => {
        const {
            search_id,
            tool_use_id,
            type,
            message,
            result
        } = event ?? {};

        const response = responseLookup[type];

        if (!response) {
            return;
        }

        const item = {
            searchId: search_id,
            ...(tool_use_id && {
                toolId: tool_use_id
            }),
            ...response,
            ...(message && {
                label: message
            }),
            ...(result && {
                result
            })
        };

        // Search messages are always new display items
        if (response.operation === OPERATION.SEARCH) {
            state.items.push(item);
            return;
        }

        const toolId = tool_use_id;

        if (!toolId) {
            return;
        }

        // Tool start creates a new display item
        if (type === RESPONSE_TYPE.TOOL_START) {
            state.items.push(item);
            return;
        }

        // Tool complete/error updates the existing item
        const itemIndex = state.items.findIndex(
            (existingItem) => existingItem.toolId === toolId &&
                message === undefined
        );

        if (itemIndex !== -1) {
            state.items[itemIndex] = {
                ...state.items[itemIndex],
                ...item
            };
        }
        else {
            state.items.push(item);
        }
    });

    return state;
};

export const searchTestData = [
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
        type: RESPONSE_TYPE.TOOL_COMPLETE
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
        type: RESPONSE_TYPE.TOOL_ERROR
    },
    {
        search_id: '502',
        tool_use_id: 1525,
        type: RESPONSE_TYPE.TOOL_START,
        message: (
            <>
                Applying filters based on grants and loans that went <br /> 
                to schools in Anne Arundel county, <br />
                Maryland
            </>
        )
    },
    {
        search_id: '502',
        tool_use_id: 1525,
        type: RESPONSE_TYPE.TOOL_COMPLETE,
        message: 'Success'
    },
    {
        search_id: '502',
        type: RESPONSE_TYPE.SEARCH_COMPLETE,
        message: (
            <>
                Showing results for schools in Anne Arundel county that <br />
                receive over $500,000 in federal <br />
                funding
            </>

        ),
        result: '16ebdca405791cb0f23d4c7120606fa1'
    }

];

export const smartAssistQueryReviewTestData = [
    {
        search_id: '503',
        tool_use_id: 1526,
        type: RESPONSE_TYPE.TOOL_START,
        message: 'Checking your search'
    },
    {
        search_id: '503',
        tool_use_id: 1526,
        type: RESPONSE_TYPE.TOOL_COMPLETE,
        message: 'Review complete'
    },
    {
        search_id: '503',
        type: RESPONSE_TYPE.SEARCH_START,
        message: 'Searching awards for SNAP in 2022'
    },
    {
        search_id: '503',
        tool_use_id: 1527,
        type: RESPONSE_TYPE.TOOL_START,
        message: 'Selecting fiscal year 2022'
    },
    {
        search_id: '503',
        tool_use_id: 1527,
        type: RESPONSE_TYPE.TOOL_COMPLETE,
        message: 'Success'
    },
    {
        search_id: '503',
        tool_use_id: 1528,
        type: RESPONSE_TYPE.TOOL_START,
        message: 'Selecting assistance listings for SNAP'
    },
    {
        search_id: '503',
        tool_use_id: 1528,
        type: RESPONSE_TYPE.TOOL_COMPLETE,
        message: 'Success'
    },
    {
        search_id: '503',
        type: RESPONSE_TYPE.SEARCH_COMPLETE,
        message: `Showing results for SNAP awards in fiscal 
                    year 2022.`,
        result: '26ebdca405791cb0f23d4c7120606fa1'
    }
    // {
    //     search_id: '503',
    //     type: RESPONSE_TYPE.OUT_OF_SCOPE,
    //     message: `Smart Assist can't help with this
    //             question. Awards are not labeled by
    //             the net worth of recipient.`
    // }
    // {
    //     type: RESPONSE_TYPE.SEARCH_BLOCKED,
    //     message: `Smart Assist can't help with that,
    //                 please try a different search.`
    // }
];
