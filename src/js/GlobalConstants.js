/**
 * GlobalConstants.js
 * Created by Maxwell Kendall 7/8/19
*/

import { localConstants as local } from './LocalConstants';

// import.meta.env.* values are injected at build time by the `define` block in vite.config.js
const filesServerUrlByEnv = {
    sandbox: 'https://files-nonprod.usaspending.gov',
    qat: 'https://files-nonprod.usaspending.gov',
    staging: 'https://files-staging.usaspending.gov',
    prod: 'https://files.usaspending.gov'
};

const env = import.meta.env.ENV;

const globalConstants = {
    API: local?.API || import.meta.env.VITE_USASPENDING_API || 'https://api.usaspending.gov/api/',
    LOCAL: false,
    QAT: (env === 'qat' || env === 'sandbox'),
    STAGING: (env === 'staging'),
    PERF_LOG: false,
    MAPBOX_TOKEN: local?.MAPBOX_TOKEN || import.meta.env.MAPBOX_TOKEN,
    PROD: env === 'prod',
    FILES_SERVER_BASE_URL: import.meta.env.FILES_SERVER_BASE_URL || filesServerUrlByEnv[env],
    DUNS_LABEL: 'Legacy ',
    REQUEST_VERSION: '2020-06-01',
    FEATURED_CONTENT_ROTATION: 'week', // "week" or "sprint"
    // a separate API base URL for the Smart Assist key check, for local development only (null in every other build,
    // which uses API)
    LLM_API: import.meta.env.MODE === 'development' ? (local?.LLM_API || null) : null,
    // a fixed Smart Assist key for local development only; every other build ignores it and relies on the key from the visitor's link
    LLM_HEADER_VALUE: import.meta.env.MODE === 'development' ?
        (local?.LLM_HEADER_VALUE || import.meta.env.X_LLM_API_KEY || null) :
        null
};

// Named exports are kept alongside the default so both
// `import GlobalConstants from` and `import { QAT } from` keep working.
export const {
    API,
    LOCAL,
    QAT,
    STAGING,
    PERF_LOG,
    MAPBOX_TOKEN,
    PROD,
    FILES_SERVER_BASE_URL,
    DUNS_LABEL,
    REQUEST_VERSION,
    FEATURED_CONTENT_ROTATION,
    LLM_API,
    LLM_HEADER_VALUE
} = globalConstants;

export default globalConstants;
