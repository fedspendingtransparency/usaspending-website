/**
 * useDarkMode.js
 * Holds the dark mode preference, keeps <html class="dark-mode"> in sync, and persists changes.
 */

import { useState, useEffect, useCallback } from 'react';
import { getStoredDarkMode, setStoredDarkMode, applyDarkMode } from 'helpers/darkModeHelper';

const useDarkMode = () => {
    const [isDark, setIsDark] = useState(getStoredDarkMode);

    useEffect(() => {
        applyDarkMode(isDark);
    }, [isDark]);

    const toggle = useCallback(() => {
        setIsDark((previous) => {
            const next = !previous;
            setStoredDarkMode(next);
            return next;
        });
    }, []);

    return [isDark, toggle];
};

export default useDarkMode;
