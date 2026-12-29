/**
 * @jest-environment jsdom
 *
 * smartAssistKey-test.js
 * Created by Nick Torres 12/22/2026
 */

import {
    SMART_ASSIST_STORAGE_KEY,
    captureSmartAssistKey,
    checkSmartAssistKey,
    clearSmartAssistKey,
    getSmartAssistKey
} from 'helpers/smartAssistKey';
import GlobalConstants from 'GlobalConstants';

describe('development fallback key', () => {
    beforeEach(() => {
        clearSmartAssistKey();
        window.sessionStorage.clear();
    });

    afterEach(() => {
        delete GlobalConstants.LLM_HEADER_VALUE;
    });

    it('is used when the visitor has no key of their own', () => {
        GlobalConstants.LLM_HEADER_VALUE = 'dev-key';
        expect(getSmartAssistKey()).toBe('dev-key');
    });

    it('loses to the key from the visitor\'s link', () => {
        GlobalConstants.LLM_HEADER_VALUE = 'dev-key';
        window.sessionStorage.setItem(SMART_ASSIST_STORAGE_KEY, 'link-key');
        expect(getSmartAssistKey()).toBe('link-key');
    });

    it('is not a key at all when it is empty or missing, as in every non-development build', () => {
        GlobalConstants.LLM_HEADER_VALUE = null;
        expect(getSmartAssistKey()).toBeNull();
        delete GlobalConstants.LLM_HEADER_VALUE;
        expect(getSmartAssistKey()).toBeNull();
    });
});

describe('smartAssistKey', () => {
    beforeEach(() => {
        clearSmartAssistKey();
        window.sessionStorage.clear();
        window.history.replaceState({}, '', '/');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('captureSmartAssistKey', () => {
        it('stores the key and removes it from the address bar', () => {
            window.history.replaceState({}, '', '/?smart-assist=abc123');

            expect(captureSmartAssistKey()).toBe('abc123');
            expect(getSmartAssistKey()).toBe('abc123');
            expect(window.location.search).toBe('');
            expect(window.location.pathname).toBe('/');
        });

        it('leaves other query parameters and the hash alone', () => {
            window.history.replaceState({}, '', '/search?foo=1&smart-assist=abc123&bar=2#section');

            captureSmartAssistKey();

            expect(window.location.pathname).toBe('/search');
            expect(window.location.search).toBe('?foo=1&bar=2');
            expect(window.location.hash).toBe('#section');
        });

        it('keeps the key for later pages that do not carry the parameter', () => {
            window.history.replaceState({}, '', '/?smart-assist=abc123');
            captureSmartAssistKey();

            window.history.replaceState({}, '', '/search');
            expect(captureSmartAssistKey()).toBe('abc123');
        });

        it('returns null and stores nothing when there is no key', () => {
            expect(captureSmartAssistKey()).toBeNull();
            expect(getSmartAssistKey()).toBeNull();
        });

        it('ignores an empty parameter', () => {
            window.history.replaceState({}, '', '/?smart-assist=');
            expect(captureSmartAssistKey()).toBeNull();
            expect(getSmartAssistKey()).toBeNull();
        });

        it('replaces a previously stored key with the new one', () => {
            window.sessionStorage.setItem(SMART_ASSIST_STORAGE_KEY, 'old');
            window.history.replaceState({}, '', '/?smart-assist=new');

            expect(captureSmartAssistKey()).toBe('new');
            expect(getSmartAssistKey()).toBe('new');
        });

        it('decodes an encoded key', () => {
            window.history.replaceState({}, '', '/?smart-assist=a%2Bb%3D');
            expect(captureSmartAssistKey()).toBe('a+b=');
        });

        it('holds the key in memory, and still removes it from the URL, when storage is unavailable', () => {
            jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
                throw new Error('storage disabled');
            });
            window.history.replaceState({}, '', '/?smart-assist=abc123');

            expect(captureSmartAssistKey()).toBe('abc123');
            expect(getSmartAssistKey()).toBe('abc123');
            expect(window.location.search).toBe('');

            clearSmartAssistKey();
            expect(getSmartAssistKey()).toBeNull();
        });

        it('preserves the history state object', () => {
            window.history.replaceState({ from: 'test' }, '', '/?smart-assist=abc123');
            captureSmartAssistKey();
            expect(window.history.state).toEqual({ from: 'test' });
        });
    });

    describe('getSmartAssistKey and clearSmartAssistKey', () => {
        it('returns null when nothing is stored', () => {
            expect(getSmartAssistKey()).toBeNull();
        });

        it('returns null instead of throwing when storage cannot be read', () => {
            jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
                throw new Error('storage disabled');
            });
            expect(getSmartAssistKey()).toBeNull();
        });

        it('clears a stored key', () => {
            window.sessionStorage.setItem(SMART_ASSIST_STORAGE_KEY, 'abc123');
            clearSmartAssistKey();
            expect(getSmartAssistKey()).toBeNull();
        });

        it('does not throw when storage cannot be written', () => {
            jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
                throw new Error('storage disabled');
            });
            expect(() => clearSmartAssistKey()).not.toThrow();
        });
    });
});

describe('checkSmartAssistKey', () => {
    afterEach(() => {
        delete global.fetch;
        delete GlobalConstants.LLM_API;
    });

    it('uses the site API for the check by default', async () => {
        global.fetch = jest.fn(() => Promise.resolve({ status: 204 }));
        await checkSmartAssistKey('abc123');
        expect(global.fetch.mock.calls[0][0]).toBe(`${GlobalConstants.API}v2/llm/auth-check/`);
    });

    it('uses LLM_API for the check when a local development build sets it', async () => {
        GlobalConstants.LLM_API = 'https://llm.example.test/api/';
        global.fetch = jest.fn(() => Promise.resolve({ status: 204 }));
        await checkSmartAssistKey('abc123');
        expect(global.fetch.mock.calls[0][0]).toBe('https://llm.example.test/api/v2/llm/auth-check/');
    });

    it('falls back to the site API when LLM_API is null', async () => {
        GlobalConstants.LLM_API = null;
        global.fetch = jest.fn(() => Promise.resolve({ status: 204 }));
        await checkSmartAssistKey('abc123');
        expect(global.fetch.mock.calls[0][0]).toBe(`${GlobalConstants.API}v2/llm/auth-check/`);
    });

    it('gets the key as the X-LLM-API-Key header to the auth-check endpoint', async () => {
        global.fetch = jest.fn(() => Promise.resolve({ status: 204 }));
        await checkSmartAssistKey('abc123');

        expect(global.fetch).toHaveBeenCalledTimes(1);
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toMatch(/v2\/llm\/auth-check\/$/);
        expect(options).toEqual({ method: 'GET', headers: { 'X-LLM-API-Key': 'abc123' } });
    });

    it('is valid on a 204', async () => {
        global.fetch = jest.fn(() => Promise.resolve({ status: 204 }));
        await expect(checkSmartAssistKey('abc123')).resolves.toBe(true);
    });

    it('is invalid on a 401', async () => {
        global.fetch = jest.fn(() => Promise.resolve({ status: 401 }));
        await expect(checkSmartAssistKey('abc123')).resolves.toBe(false);
    });

    it('throws, rather than calling the key invalid, on any other status', async () => {
        global.fetch = jest.fn(() => Promise.resolve({ status: 500 }));
        await expect(checkSmartAssistKey('abc123')).rejects.toThrow('status 500');
    });

    it('throws on a network failure', async () => {
        global.fetch = jest.fn(() => Promise.reject(new Error('offline')));
        await expect(checkSmartAssistKey('abc123')).rejects.toThrow('offline');
    });
});
