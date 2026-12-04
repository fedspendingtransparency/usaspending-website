/**
 * darkModeHelper.js
 * Reads, persists, and applies the user's dark mode preference.
 * The `dark-mode` class on <html> is also set before first paint by an inline script in index.ejs;
 * keep DARK_MODE_COOKIE in sync with that script.
 */

import Cookies from 'js-cookie';

export const DARK_MODE_COOKIE = 'usaspending_dark_mode';
export const DARK_MODE_CLASS = 'dark-mode';
// set on <html> while on the themed Advanced Search page so its dark canvas does not depend on :has()
export const SEARCH_PAGE_CLASS = 'dm-search';
export const SEARCH_PAGE_PATH = '/search';

export const getStoredDarkMode = () => Cookies.get(DARK_MODE_COOKIE) === 'true';

// A Secure cookie is silently dropped by browsers on a plain http origin (dev, QAT or LAN hosts), so the preference
// would reset on every reload there. Only ask for Secure when the page itself is served over https.
export const setStoredDarkMode = (isDark, protocol = window.location.protocol) => {
    Cookies.set(DARK_MODE_COOKIE, isDark ? 'true' : 'false', {
        expires: 365,
        secure: protocol === 'https:',
        sameSite: 'lax'
    });
};

// toggles only the class on <html>; never touch body.className (the mobile nav uses it)
export const applyDarkMode = (isDark) => {
    document.documentElement.classList.toggle(DARK_MODE_CLASS, isDark);
};

export const applySearchPage = (pathname) => {
    document.documentElement.classList.toggle(SEARCH_PAGE_CLASS, pathname === SEARCH_PAGE_PATH);
};
