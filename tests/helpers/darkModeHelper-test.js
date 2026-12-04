/**
 * @jest-environment jsdom
 *
 * darkModeHelper-test.js
 */

import Cookies from 'js-cookie';
import {
    DARK_MODE_COOKIE,
    DARK_MODE_CLASS,
    getStoredDarkMode,
    setStoredDarkMode,
    applyDarkMode,
    applySearchPage,
    SEARCH_PAGE_CLASS
} from '../../src/js/helpers/darkModeHelper';

jest.mock('js-cookie', () => ({
    __esModule: true,
    default: { get: jest.fn(), set: jest.fn() }
}));

describe('darkModeHelper', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        document.documentElement.className = '';
    });

    describe('getStoredDarkMode', () => {
        it('is true only when the cookie is exactly "true"', () => {
            Cookies.get.mockReturnValue('true');
            expect(getStoredDarkMode()).toBe(true);
            expect(Cookies.get).toHaveBeenCalledWith(DARK_MODE_COOKIE);
        });

        it.each([['false'], [undefined], [''], ['1'], ['TRUE'], ['[object Object]']])(
            'is false for %p',
            (value) => {
                Cookies.get.mockReturnValue(value);
                expect(getStoredDarkMode()).toBe(false);
            }
        );
    });

    describe('setStoredDarkMode', () => {
        it('stores "true" with a one year, lax cookie that is Secure on https', () => {
            setStoredDarkMode(true, 'https:');
            expect(Cookies.set).toHaveBeenCalledWith(DARK_MODE_COOKIE, 'true', {
                expires: 365,
                secure: true,
                sameSite: 'lax'
            });
        });

        it('does not ask for Secure on plain http, where browsers would drop the cookie', () => {
            setStoredDarkMode(true, 'http:');
            expect(Cookies.set).toHaveBeenCalledWith(DARK_MODE_COOKIE, 'true', expect.objectContaining({ secure: false }));
        });

        it('defaults to the protocol of the current page (http under jsdom)', () => {
            setStoredDarkMode(true);
            expect(Cookies.set).toHaveBeenCalledWith(DARK_MODE_COOKIE, 'true', expect.objectContaining({ secure: false }));
        });

        it('stores "false" when turned off', () => {
            setStoredDarkMode(false, 'https:');
            expect(Cookies.set).toHaveBeenCalledWith(DARK_MODE_COOKIE, 'false', expect.any(Object));
        });
    });

    describe('applyDarkMode', () => {
        it('adds and removes the class on <html>', () => {
            applyDarkMode(true);
            expect(document.documentElement).toHaveClass(DARK_MODE_CLASS);
            applyDarkMode(false);
            expect(document.documentElement).not.toHaveClass(DARK_MODE_CLASS);
        });

        it('does not touch other classes on <html> or <body>', () => {
            document.documentElement.classList.add('keep-me');
            document.body.className = 'show-mobile-nav';
            applyDarkMode(true);
            expect(document.documentElement).toHaveClass('keep-me');
            expect(document.body).toHaveClass('show-mobile-nav');
            document.body.className = '';
        });
    });


    describe('applySearchPage', () => {
        it('sets dm-search only on exactly /search', () => {
            applySearchPage('/search');
            expect(document.documentElement).toHaveClass(SEARCH_PAGE_CLASS);
            applySearchPage('/search/smart-assist');
            expect(document.documentElement).not.toHaveClass(SEARCH_PAGE_CLASS);
            applySearchPage('/search');
            applySearchPage('/');
            expect(document.documentElement).not.toHaveClass(SEARCH_PAGE_CLASS);
        });
    });
});
