export const NL_INPUT_MAX_CHARS = 500;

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

const { SEARCH, TOOL, FALLBACK } = OPERATION;
const { START, COMPLETE, ERROR, INIT, BLOCKED, UNSUPPORTED } = VARIANT;

export const responseLookup = {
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

export const SMART_ASSIST_ROUTE = '/search/smart-assist';

export const SMART_ASSIST_QUERY_ANALYTICS = {
    category: 'Smart Assist - Query',
    submitted: 'Query Submitted',
    cleared: 'Input Cleared'
};
