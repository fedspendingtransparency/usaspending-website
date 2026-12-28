/**
 * @jest-environment jsdom
 *
 * Hero-test.jsx
 */

import React from 'react';
import { createStore } from 'redux';
import reducer from '../../../src/js/redux/reducers/index';
import { setSmartAssistIsVisible } from '../../../src/js/redux/actions/search/searchViewActions';
import { render, screen } from '../../testResources/test-utils';
import Hero from '../../../src/js/components/homepage/Hero/Hero';

// explicit named exports: the shared GlobalConstants mock has none, which would make `undefined === undefined`
// enable Smart Assist for every test
jest.mock('GlobalConstants', () => ({
    __esModule: true,
    QAT: false,
    LLM_HEADER_VALUE: 'test-key',
    default: {}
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

describe('Homepage Hero height', () => {
    afterEach(() => {
        window.history.pushState({}, '', '/');
    });

    it('is 700px tall when Smart Assist is not shown', () => {
        render(<Hero />);
        expect(screen.getByTestId('default-hero')).toBeInTheDocument();
        expect(getHero()).toHaveStyle({ height: '700px' });
    });

    it('leaves the height alone when Smart Assist is turned on in the store', () => {
        const store = createStore(reducer);
        store.dispatch(setSmartAssistIsVisible(true));
        render(<Hero />, { store });
        expect(screen.getByTestId('smart-assist-hero')).toBeInTheDocument();
        expect(getHero().style.height).toBe('');
    });

    it('leaves the height alone when Smart Assist is turned on by the smart-assist query parameter', () => {
        window.history.pushState({}, '', '/?smart-assist=test-key');
        render(<Hero />);
        expect(screen.getByTestId('smart-assist-hero')).toBeInTheDocument();
        expect(getHero().style.height).toBe('');
    });

    it('does not treat a wrong query parameter value as Smart Assist', () => {
        window.history.pushState({}, '', '/?smart-assist=wrong');
        render(<Hero />);
        expect(screen.getByTestId('default-hero')).toBeInTheDocument();
        expect(getHero()).toHaveStyle({ height: '700px' });
    });
});
