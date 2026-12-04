/**
 * useDarkMode.js
 * Holds the dark mode preference, keeps <html class="dark-mode"> in sync, and persists changes.
 */

import { useState, useEffect, useCallback } from 'react';
import { getStoredDarkMode, setStoredDarkMode, applyDarkMode } from 'helpers/darkModeHelper';

const useDarkMode = () => {
    const [isDark, setIsDark] = useState(getStoredDarkMode);

    // side effects live here, not in the state updater below (React may call updaters more than once)
    useEffect(() => {
        applyDarkMode(isDark);
        // only write when the preference actually changed, so a visit that never toggles stores nothing and a
        // repeated effect run (StrictMode) is a no-op
        if (getStoredDarkMode() !== isDark) setStoredDarkMode(isDark);
    }, [isDark]);

    const toggle = useCallback(() => setIsDark((previous) => !previous), []);

    return [isDark, toggle];
};

export default useDarkMode;
