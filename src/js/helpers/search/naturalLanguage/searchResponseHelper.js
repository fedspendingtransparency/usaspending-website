/**
 * searchResponseHelper.js
 * Created by Trey Morgan 9/14/2026
 */

import { RESPONSE_TYPE, OPERATION, responseLookup } from "../../../components/search/collapsibleSidebar/NLConstants";

const OPERATIONS = [OPERATION.SEARCH, OPERATION.FALLBACK];

// eslint-disable-next-line import/prefer-default-export
export const buildResponseState = (data = []) => {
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
            }),
            // an out of scope response carries a header and suggested queries in its result block
            ...(type === RESPONSE_TYPE.OUT_OF_SCOPE && {
                header: result?.header,
                suggestions: result?.suggestions ?? []
            })
        };

        // Search and fallback messages are always new display items
        if (OPERATIONS.includes(response.operation)) {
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

        const itemIndex = state.items.findIndex(
            (existingItem) => existingItem.toolId === toolId
        );

        if (itemIndex === -1) {
            return;
        }

        const isError = type === RESPONSE_TYPE.TOOL_ERROR;

        // Tool complete/error updates the existing item's variant and icon
        // Error replaces the label and complete keeps the previous one
        state.items[itemIndex] = {
            ...state.items[itemIndex],
            variant: item.variant,
            icon: item.icon,
            label: isError ? message : state.items[itemIndex].label
        };
    });
    return state;
};
