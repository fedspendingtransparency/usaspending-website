/**
 * smartAssistKey.js
 *
 * Smart Assist access key handed out in a link: https://www.usaspending.gov/?smart-assist=<key>
 * The key is read from the URL once, kept for the browser session, and removed from the address bar so it does
 * not stay in the visible URL, browser history entries created afterwards, or the page URL that analytics read.
 *
 * Created by Nick Torres 12/22/2026
 */

import GlobalConstants from 'GlobalConstants';

export const SMART_ASSIST_PARAM = 'smart-assist';
export const SMART_ASSIST_STORAGE_KEY = 'usaspending-smart-assist-key';

// used only when sessionStorage is unavailable: the key then lasts until the page is reloaded
let memoryKey = null;

// sessionStorage throws in some privacy modes and when storage is disabled; no storage means no key, not a crash
const readStorage = () => {
    try {
        return window.sessionStorage.getItem(SMART_ASSIST_STORAGE_KEY);
    }
    catch {
        return null;
    }
};

const writeStorage = (value) => {
    try {
        window.sessionStorage.setItem(SMART_ASSIST_STORAGE_KEY, value);
        return true;
    }
    catch {
        return false;
    }
};

// the key from the visitor's link wins; development builds can fall back to a fixed key (GlobalConstants.LLM_HEADER_VALUE,
// null in every other build)
export const getSmartAssistKey = () => readStorage() || memoryKey || GlobalConstants.LLM_HEADER_VALUE || null;

export const clearSmartAssistKey = () => {
    memoryKey = null;
    try {
        window.sessionStorage.removeItem(SMART_ASSIST_STORAGE_KEY);
    }
    catch {
        // nothing stored, nothing to clear
    }
};

// Moves the key from the URL into session storage and removes it from the address bar. Other query parameters
// and the hash are left as they were. If session storage is unavailable the key is held in memory instead, so it
// still leaves the URL and works until the page is reloaded. Returns the key that is now active, or null.
export const captureSmartAssistKey = () => {
    const params = new URLSearchParams(window.location.search);
    const key = params.get(SMART_ASSIST_PARAM);

    if (!key) return getSmartAssistKey();
    if (!writeStorage(key)) memoryKey = key;

    params.delete(SMART_ASSIST_PARAM);
    const search = params.toString();
    window.history.replaceState(
        window.history.state,
        '',
        `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
    );
    return key;
};

// Asks the API whether the key is valid: 204 means yes, 401 means no. Any other outcome (server error, network
// failure) says nothing about the key, so it throws and the caller keeps the key for a later attempt.
export const checkSmartAssistKey = async (key) => {
    // a local development build can point the check at another API (GlobalConstants.LLM_API); otherwise it uses the site's API
    const response = await fetch(`${GlobalConstants.LLM_API || GlobalConstants.API}v2/llm/auth-check/`, {
        method: 'GET',
        headers: { 'X-LLM-API-Key': key }
    });

    if (response.status === 204) return true;
    if (response.status === 401) return false;
    throw new Error(`Smart Assist key check failed with status ${response.status}`);
};
