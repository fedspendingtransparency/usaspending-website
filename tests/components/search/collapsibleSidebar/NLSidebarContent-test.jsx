/**
 * @jest-environment jsdom
 *
 * NLSidebarContent-test.jsx
 */

import React from 'react';
import { createStore } from 'redux';
import { fireEvent } from '@testing-library/react';
import { render, screen } from '../../../testResources/test-utils';
import reducer from '../../../../src/js/redux/reducers/index';
import { setIsSearchActive, setIsNLSearchComplete } from '../../../../src/js/redux/actions/sidebar/sidebarActions';
import NLSidebarContent from '../../../../src/js/components/search/collapsibleSidebar/NLSidebarContent';
import Analytics from '../../../../src/js/helpers/analytics/Analytics';

const mockFireQueryEvent = jest.fn();

jest.mock('../../../../src/js/components/search/collapsibleSidebar/NLAnimatedTour', () => ({
    __esModule: true,
    default: { drive: jest.fn() }
}));

jest.mock('../../../../src/js/hooks/useFireQueryEvent', () => ({
    __esModule: true,
    default: () => mockFireQueryEvent
}));

jest.mock('../../../../src/js/helpers/analytics/Analytics', () => ({
    __esModule: true,
    default: { event: jest.fn() }
}));

const renderContent = (text, { searchActive = false, searchComplete = false } = {}) => {
    const store = createStore(reducer);
    store.dispatch(setIsSearchActive(searchActive));
    store.dispatch(setIsNLSearchComplete(searchComplete));
    const startNLSearch = jest.fn();

    render(
        <NLSidebarContent
            hintOnClick={jest.fn()}
            text={text}
            setText={jest.fn()}
            startNLSearch={startNLSearch}
            data={[]}
            cancelQuery={jest.fn()} />,
        { store }
    );

    return {
        store,
        startNLSearch,
        textarea: screen.queryByPlaceholderText(/Begin typing/),
        submitButton: document.querySelector('.natural-language-submit')
    };
};

describe('NLSidebarContent submit paths', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('smart-assist-input Enter key', () => {
        it('submits the search, activates it, fires the query event, and prevents a newline', () => {
            const { store, startNLSearch, textarea } = renderContent('Who got the most grants?');
            // fireEvent returns false when preventDefault was called
            const notPrevented = fireEvent.keyDown(textarea, { key: 'Enter' });

            expect(notPrevented).toBe(false);
            expect(startNLSearch).toHaveBeenCalledTimes(1);
            expect(startNLSearch).toHaveBeenCalledWith();
            expect(mockFireQueryEvent).toHaveBeenCalledTimes(1);
            expect(store.getState().sidebar.isSearchActive).toBe(true);
        });

        it('inserts a newline instead of submitting on Shift+Enter', () => {
            const { store, startNLSearch, textarea } = renderContent('Who got the most grants?');
            const notPrevented = fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });

            expect(notPrevented).toBe(true);
            expect(startNLSearch).not.toHaveBeenCalled();
            expect(mockFireQueryEvent).not.toHaveBeenCalled();
            expect(store.getState().sidebar.isSearchActive).toBe(false);
        });

        it.each([
            ['empty', ''],
            ['whitespace-only', '   ']
        ])('does not submit an %s prompt', (name, text) => {
            const { store, startNLSearch, textarea } = renderContent(text);
            fireEvent.keyDown(textarea, { key: 'Enter' });

            expect(startNLSearch).not.toHaveBeenCalled();
            expect(mockFireQueryEvent).not.toHaveBeenCalled();
            expect(store.getState().sidebar.isSearchActive).toBe(false);
        });

        it('does not submit repeatedly while Enter is held down', () => {
            const { startNLSearch, textarea } = renderContent('Who got the most grants?');
            fireEvent.keyDown(textarea, { key: 'Enter', repeat: true });
            expect(startNLSearch).not.toHaveBeenCalled();
        });

        it('ignores Enter while an IME composition is in progress', () => {
            const { startNLSearch, textarea } = renderContent('Who got the most grants?');
            fireEvent.keyDown(textarea, { key: 'Enter', isComposing: true });
            expect(startNLSearch).not.toHaveBeenCalled();
        });

        it('ignores other keys', () => {
            const { startNLSearch, textarea } = renderContent('Who got the most grants?');
            fireEvent.keyDown(textarea, { key: 'a' });
            expect(startNLSearch).not.toHaveBeenCalled();
        });
    });

    describe('search button', () => {
        it('takes the same path as Enter when there is text', () => {
            const { store, startNLSearch, submitButton } = renderContent('Who got the most grants?');
            fireEvent.click(submitButton);

            expect(startNLSearch).toHaveBeenCalledTimes(1);
            expect(startNLSearch).toHaveBeenCalledWith();
            expect(mockFireQueryEvent).toHaveBeenCalledTimes(1);
            expect(store.getState().sidebar.isSearchActive).toBe(true);
        });

        it('does nothing with an empty prompt, matching Enter', () => {
            const { store, startNLSearch, submitButton } = renderContent('');
            fireEvent.click(submitButton);

            expect(startNLSearch).not.toHaveBeenCalled();
            expect(mockFireQueryEvent).not.toHaveBeenCalled();
            expect(store.getState().sidebar.isSearchActive).toBe(false);
        });

        it('returns to the input and logs a new search once a search is complete', () => {
            const { store, startNLSearch, submitButton } = renderContent(
                'Who got the most grants?',
                { searchActive: true, searchComplete: true }
            );
            expect(submitButton).toHaveTextContent('Start a new search');
            fireEvent.click(submitButton);

            expect(startNLSearch).not.toHaveBeenCalled();
            expect(store.getState().sidebar.isSearchActive).toBe(false);
            expect(Analytics.event).toHaveBeenCalledWith(expect.objectContaining({
                category: 'Smart Assist - Refinement',
                action: 'New Search Started'
            }));
            expect(mockFireQueryEvent).toHaveBeenCalledTimes(1);
        });

        it('is disabled while a search is running', () => {
            const { submitButton } = renderContent(
                'Who got the most grants?',
                { searchActive: true, searchComplete: false }
            );
            expect(submitButton).toBeDisabled();
        });
    });
});

describe('NLSidebarContent suggestions', () => {
    const suggestions = ['Federal funding for DC in 2025', 'Federal funding for Wyoming in 2025'];
    const firstSearch = [
        { type: 'search_start', search_id: 's1', message: 'Checking your question' },
        { type: 'out_of_scope', search_id: 's1', result: { header: 'Instead, try:', suggestions } }
    ];

    const renderSuggestions = (data) => {
        const store = createStore(reducer);
        store.dispatch(setIsSearchActive(true));
        store.dispatch(setIsNLSearchComplete(true));
        const startNLSearch = jest.fn();
        const ui = (d) => (
            <NLSidebarContent
                hintOnClick={jest.fn()}
                text="Who got more federal funding, DC or Wyoming?"
                setText={jest.fn()}
                startNLSearch={startNLSearch}
                data={d}
                cancelQuery={jest.fn()} />
        );
        const utils = render(ui(data), { store });
        return { ...utils, ui, startNLSearch };
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('searches a clicked suggestion, appending to the original search', () => {
        const { startNLSearch } = renderSuggestions(firstSearch);
        fireEvent.click(screen.getByText(suggestions[0]));

        expect(startNLSearch).toHaveBeenCalledWith(suggestions[0], { append: true });
        expect(mockFireQueryEvent).toHaveBeenCalledTimes(1);
        expect(Analytics.event).toHaveBeenCalledWith(expect.objectContaining({
            category: 'Smart Assist - Refinement',
            action: 'Suggestion Selected'
        }));
    });

    it('keeps the original search and shows only the selected suggestion', () => {
        renderSuggestions(firstSearch);
        fireEvent.click(screen.getByText(suggestions[0]));

        expect(screen.getByText('Who got more federal funding, DC or Wyoming?')).toBeInTheDocument();
        expect(screen.getByText('Checking your question')).toBeInTheDocument();
        expect(screen.getByText(suggestions[0]).closest('button')).toHaveClass('selected');
        expect(screen.queryByText(suggestions[1])).not.toBeInTheDocument();
    });

    it('shows the follow up search under its own progress heading', () => {
        const { rerender, ui } = renderSuggestions(firstSearch);
        fireEvent.click(screen.getByText(suggestions[0]));

        rerender(ui([
            ...firstSearch,
            { type: 'search_start', search_id: 's2', message: 'Checking your question' },
            { type: 'tool_start', search_id: 's2', tool_use_id: 't1', message: 'Searching for DC' }
        ]));

        expect(screen.getAllByText('Progress:')).toHaveLength(2);
        // once in the list and once in the status region
        expect(screen.getAllByText('Searching for DC')).toHaveLength(2);
        // the follow up search does not repeat "Checking your question" (the status region isn't showing it)
        expect(screen.getAllByText('Checking your question')).toHaveLength(1);
    });

    it('announces the latest message in a status region that is always mounted', () => {
        const { rerender, ui } = renderSuggestions([firstSearch[0]]);
        // NLFeedback has its own status role once the search is complete, so take the first (ours)
        const status = screen.getAllByRole('status')[0];
        expect(status).toHaveTextContent('Checking your question');

        rerender(ui(firstSearch));
        // the same element is updated, not replaced
        expect(screen.getAllByRole('status')[0]).toBe(status);
        expect(status).toHaveTextContent('Instead, try:');
    });
});
