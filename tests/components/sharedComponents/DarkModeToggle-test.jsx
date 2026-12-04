/**
 * @jest-environment jsdom
 *
 * DarkModeToggle-test.jsx
 */

import React from 'react';
import Cookies from 'js-cookie';
import { render, screen, fireEvent } from '../../testResources/test-utils';
import DarkModeToggle from '../../../src/js/components/sharedComponents/DarkModeToggle';
import { DARK_MODE_COOKIE } from '../../../src/js/helpers/darkModeHelper';

jest.mock('js-cookie', () => ({
    __esModule: true,
    default: { get: jest.fn(), set: jest.fn() }
}));

jest.mock('@fortawesome/react-fontawesome', () => ({
    FontAwesomeIcon: () => <span data-testid="icon" />
}));

describe('DarkModeToggle', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        Cookies.get.mockReturnValue(undefined);
        document.documentElement.className = '';
        window.history.pushState({}, '', '/');
    });

    it('renders an unpressed button labelled "Dark mode" by default', () => {
        render(<DarkModeToggle />);
        const button = screen.getByRole('button', { name: /dark mode/i });
        expect(button).toHaveAttribute('aria-pressed', 'false');
        expect(button).toHaveAttribute('title', 'Turn on dark mode');
        expect(document.documentElement).not.toHaveClass('dark-mode');
    });

    it('is icon only, with the name "Dark mode" provided by aria-label', () => {
        render(<DarkModeToggle />);
        const button = screen.getByRole('button', { name: 'Dark mode' });
        expect(button).toHaveAttribute('aria-label', 'Dark mode');
        expect(button).toHaveTextContent('');
        expect(screen.getByTestId('icon')).toBeInTheDocument();
    });

    it('turns dark mode on when clicked, then off again', () => {
        render(<DarkModeToggle />);
        const button = screen.getByRole('button', { name: /dark mode/i });

        fireEvent.click(button);
        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(button).toHaveAttribute('title', 'Turn off dark mode');
        expect(button).toHaveClass('dark-mode-toggle--on');
        expect(document.documentElement).toHaveClass('dark-mode');
        expect(Cookies.set).toHaveBeenLastCalledWith(DARK_MODE_COOKIE, 'true', expect.any(Object));

        fireEvent.click(button);
        expect(button).toHaveAttribute('aria-pressed', 'false');
        expect(document.documentElement).not.toHaveClass('dark-mode');
        expect(Cookies.set).toHaveBeenLastCalledWith(DARK_MODE_COOKIE, 'false', expect.any(Object));
    });

    it('starts in dark mode when the saved preference is on', () => {
        Cookies.get.mockReturnValue('true');
        render(<DarkModeToggle />);
        expect(screen.getByRole('button', { name: /dark mode/i })).toHaveAttribute('aria-pressed', 'true');
        expect(document.documentElement).toHaveClass('dark-mode');
    });

    it('marks <html> as the themed search page only while on /search', () => {
        window.history.pushState({}, '', '/search');
        const { unmount } = render(<DarkModeToggle />);
        expect(document.documentElement).toHaveClass('dm-search');
        unmount();
        window.history.pushState({}, '', '/about');
        render(<DarkModeToggle />);
        expect(document.documentElement).not.toHaveClass('dm-search');
        window.history.pushState({}, '', '/');
    });

    it('ignores a malformed saved preference', () => {
        Cookies.get.mockReturnValue('banana');
        render(<DarkModeToggle />);
        expect(screen.getByRole('button', { name: /dark mode/i })).toHaveAttribute('aria-pressed', 'false');
    });
});
