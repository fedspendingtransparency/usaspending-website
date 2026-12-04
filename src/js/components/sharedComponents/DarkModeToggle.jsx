/**
 * DarkModeToggle.jsx
 * Fixed icon-only button on the left edge of every page that switches the site to a high contrast dark mode.
 * With no visible text, the accessible name is the constant aria-label; aria-pressed carries the on/off state.
 */

import React, { useEffect } from 'react';
import { useLocation } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import useDarkMode from 'hooks/useDarkMode';
import { applySearchPage } from 'helpers/darkModeHelper';

const DarkModeToggle = () => {
    const [isDark, toggle] = useDarkMode();
    const { pathname } = useLocation();

    // keeps <html class="dm-search"> in step with the route (the inline script in index.ejs sets it for the first paint)
    useEffect(() => {
        applySearchPage(pathname);
    }, [pathname]);

    return (
        <button
            type="button"
            className={`dark-mode-toggle${isDark ? ' dark-mode-toggle--on' : ''}`}
            onClick={toggle}
            aria-pressed={isDark}
            aria-label="Dark mode"
            title={isDark ? 'Turn off dark mode' : 'Turn on dark mode'}>
            <FontAwesomeIcon className="dark-mode-toggle__icon" icon={['fas', 'circle-half-stroke']} aria-hidden="true" />
        </button>
    );
};

export default DarkModeToggle;
