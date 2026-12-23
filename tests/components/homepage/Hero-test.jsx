/**
 * @jest-environment jsdom
 *
 * Hero-test.jsx
 */

import React from 'react';
import { createStore } from 'redux';
import reducer from '../../../src/js/redux/reducers/index';
import { setSmartAssistIsVisible } from '../../../src/js/redux/actions/search/searchViewActions';
import { render, screen, waitFor } from '../../testResources/test-utils';
import Hero from '../../../src/js/components/homepage/Hero/Hero';

// explicit named exports: the shared GlobalConstants mock has none, which would make QAT undefined
jest.mock('GlobalConstants', () => ({
    __esModule: true,
    QAT: false,
    default: { API: 'http://api.test/' }
}));

jest.mock('components/search/naturalLanguage/NLHeroSearch', () => ({
    __esModule: true,
    default: () => <div data-testid="smart-assist-hero" />
}));

jest.mock('components/homepage/Hero/DefaultHero', () => ({
    __esModule: true,
    default: () => <div data-testid="default-hero" />
}));

const getHero = () => document.querySelector('.homepage-hero');

const KEY = 'usaspending-smart-assist-key';

describe('Homepage Hero height', () => {
    beforeEach(() => {
        window.sessionStorage.clear();
        global.fetch = jest.fn(() => Promise.resolve({ status: 204 }));
    });

    it('is 700px tall when Smart Assist is not shown', () => {
        render(<Hero />);
        expect(screen.getByTestId('default-hero')).toBeInTheDocument();
        expect(getHero()).toHaveStyle({ height: '700px' });
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('leaves the height alone when Smart Assist is turned on in the store', () => {
        const store = createStore(reducer);
        store.dispatch(setSmartAssistIsVisible(true));
        render(<Hero />, { store });
        expect(screen.getByTestId('smart-assist-hero')).toBeInTheDocument();
        expect(getHero().style.height).toBe('');
    });

    it('shows Smart Assist, with the stylesheet height, once the API accepts the stored key', async () => {
        window.sessionStorage.setItem(KEY, 'good-key');
        render(<Hero />);

        // fails closed while the key is being checked
        expect(screen.getByTestId('default-hero')).toBeInTheDocument();

        expect(await screen.findByTestId('smart-assist-hero')).toBeInTheDocument();
        expect(getHero().style.height).toBe('');
        expect(global.fetch).toHaveBeenCalledWith(
            'http://api.test/v2/llm/auth-check/',
            expect.objectContaining({ headers: { 'X-LLM-API-Key': 'good-key' } })
        );
    });

    it('stays on the default hero and forgets the key when the API rejects it', async () => {
        window.sessionStorage.setItem(KEY, 'bad-key');
        global.fetch = jest.fn(() => Promise.resolve({ status: 401 }));
        render(<Hero />);

        await waitFor(() => expect(window.sessionStorage.getItem(KEY)).toBeNull());
        expect(screen.getByTestId('default-hero')).toBeInTheDocument();
        expect(getHero()).toHaveStyle({ height: '700px' });
    });

    it('stays on the default hero, and keeps the key, when the check itself fails', async () => {
        window.sessionStorage.setItem(KEY, 'some-key');
        global.fetch = jest.fn(() => Promise.resolve({ status: 500 }));
        render(<Hero />);

        await waitFor(() => expect(global.fetch).toHaveBeenCalled());
        expect(screen.getByTestId('default-hero')).toBeInTheDocument();
        expect(window.sessionStorage.getItem(KEY)).toBe('some-key');
    });

    it('does not read the key from the URL itself', () => {
        window.history.pushState({}, '', '/?smart-assist=abc');
        render(<Hero />);
        expect(screen.getByTestId('default-hero')).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
        window.history.pushState({}, '', '/');
    });
});
