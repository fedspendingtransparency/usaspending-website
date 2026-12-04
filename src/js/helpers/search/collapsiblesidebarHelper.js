/**
 * collapsibleSidebarHelper.jsx
 * Created by Andrea Blackwell 01/14/2025
 **/

import { OPERATION, VARIANT } from 'components/search/collapsibleSidebar/NLConstants';

export const sortAlphaNumbersLast = (arr) => arr.sort((a, b) => {
    const aIsNumber = !isNaN(parseInt(a, 10));
    const bIsNumber = !isNaN(parseInt(b, 10));

    if (aIsNumber && !bIsNumber) {
        return 1; // Numbers go after strings
    }
    if (!aIsNumber && bIsNumber) {
        return -1; // Strings go before numbers
    }
    if (aIsNumber && bIsNumber) {
        return a.code - b.code; // Sort numbers numerically
    }

    return String(a).localeCompare(String(b)); // Sort strings alphabetically
});

export const truncateItemCount = (itemCount) => {
    if (itemCount >= 1000) {
        return '999+';
    }

    return itemCount; // maybe consider string converstion here.
};

const { SEARCH, FALLBACK } = OPERATION;
const { COMPLETE, ERROR, BLOCKED, UNSUPPORTED } = VARIANT;

const COMPLETE_OPERATIONS = new Set([SEARCH, FALLBACK]);
const FINISHED_VARIANTS = new Set([COMPLETE, ERROR, BLOCKED, UNSUPPORTED]);

const MESSAGE_CONFIG = [
    {
        operation: FALLBACK,
        variant: UNSUPPORTED,
        className: '',
        icon: 'circle-info',
        title: 'Out of scope'
    },
    {
        operation: SEARCH,
        variant: BLOCKED,
        className: 'sidebar-message__error',
        icon: 'circle-exclamation',
        title: `Can't fulfill request`
    }
];

export const getMessageConfig = ({ operation, variant }) => MESSAGE_CONFIG
    .find((c) => c.operation === operation && c.variant === variant);

export const hasSidebarMessage = (item) => Boolean(getMessageConfig(item));

export const isResponseComplete = ({ operation, variant }) =>
    COMPLETE_OPERATIONS.has(operation) && FINISHED_VARIANTS.has(variant);
