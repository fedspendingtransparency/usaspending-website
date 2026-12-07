// helpers/queryBuilderHelper.js

/**
 * Converts QueryBuilder structure to API format
 * @param {Object} queryStructure - The query structure from Redux
 * @param {Object} appliedFilters - The applied filters from Redux
 * @returns {Object} - API-formatted filters object
 */
export const convertQueryBuilderToAPI = (queryStructure, appliedFilters) => {
    const convertGroup = (group) => {
        if (!group || !group.conditions || group.conditions.length === 0) {
            return null;
        }

        const apiConditions = [];

        group.conditions.forEach((condition) => {
            if (condition.type === 'group') {
                // Nested group
                const nestedGroup = convertGroup(condition);
                if (nestedGroup) {
                    apiConditions.push(nestedGroup);
                }
            } else {
                // Individual filter
                const filterObj = convertFilterToAPI(condition, appliedFilters);
                if (filterObj) {
                    apiConditions.push(filterObj);
                }
            }
        });

        if (apiConditions.length === 0) {
            return null;
        }

        return {
            operator: group.operator,
            conditions: apiConditions
        };
    };

    return convertGroup(queryStructure);
};

/**
 * Converts individual filter to API format
 */
const convertFilterToAPI = (filter, appliedFilters) => {
    const filterMap = {
        'timePeriodFY': () => {
            const years = appliedFilters.timePeriodFY || [];
            return {
                time_period: years.map(year => ({
                    start_date: `${year}-10-01`,
                    end_date: `${parseInt(year) + 1}-09-30`
                }))
            };
        },
        'awardType': () => ({
            award_type_codes: appliedFilters.awardType || []
        }),
        'selectedFundingAgencies': () => ({
            funding_agency_codes: (appliedFilters.selectedFundingAgencies || []).map(a => a.toptier_agency?.toptier_code).filter(Boolean)
        }),
        'selectedAwardingAgencies': () => ({
            awarding_agency_codes: (appliedFilters.selectedAwardingAgencies || []).map(a => a.toptier_agency?.toptier_code).filter(Boolean)
        }),
        'selectedRecipients': () => ({
            recipient_search_text: (appliedFilters.selectedRecipients || []).map(r => r.legal_entity_id)
        }),
        'awardAmounts': () => {
            const amounts = appliedFilters.awardAmounts || [];
            if (amounts.length > 0) {
                return {
                    award_amounts: amounts.map(a => ({
                        lower_bound: a.min,
                        upper_bound: a.max
                    }))
                };
            }
            return null;
        }
    };

    const converter = filterMap[filter.code];
    return converter ? converter() : null;
};

/**
 * Example output:
 * {
 *   "operator": "AND",
 *   "conditions": [
 *     {
 *       "operator": "OR",
 *       "conditions": [
 *         {"time_period": [{"start_date": "2020-10-01", "end_date": "2021-09-30"}]},
 *         {"time_period": [{"start_date": "2021-10-01", "end_date": "2022-09-30"}]}
 *       ]
 *     },
 *     {"award_type_codes": ["A", "B", "C"]}
 *   ]
 * }
 */
