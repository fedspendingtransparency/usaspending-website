/**
 * _programActivityTranslator.js
 * Created by Kevin Li 2/27/18
 *
 * The API returns one program activity per ID, but several IDs can share the same code and name.
 * The frontend collapses those into one option with a generated ID, and keeps a map from that ID
 * back to the API IDs so the selection can be translated into request filters.
 * Both functions are pure; the map lives in the redux store (filterOptions.programActivityIdMap).
 */

// collapses API program activities ({ id, code, name }) into frontend options with generated IDs
// and returns the map of each generated ID to the API IDs it stands for
export const buildProgramActivityExchange = (programActivities) => {
    const labelsToFrontend = {};
    const idMap = {};
    const options = [];

    programActivities.forEach((activity) => {
        const label = `${activity.code} - ${activity.name}`;
        let frontendId = labelsToFrontend[label];
        if (!frontendId) {
            frontendId = `pa-${options.length}`;
            labelsToFrontend[label] = frontendId;
            idMap[frontendId] = [];
            options.push({ ...activity, id: frontendId });
        }
        idMap[frontendId].push(activity.id);
    });

    return { options, idMap };
};

export const translateFrontendIDToPrimaryKeys = (frontendIds, idMap = {}) => (
    frontendIds.flatMap((frontendId) => idMap[frontendId] || [])
);
