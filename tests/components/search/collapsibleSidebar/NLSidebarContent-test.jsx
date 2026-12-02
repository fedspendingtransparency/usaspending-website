/**
 * @jest-environment jsdom
 *
 * NLSidebarContent-test.jsx
 */

import React from 'react';
import { fireEvent } from '@testing-library/react';
import { render, screen } from '../../../testResources/test-utils';
import NLSidebarContent from '../../../../src/js/components/search/collapsibleSidebar/NLSidebarContent';

jest.mock('../../../../src/js/components/search/collapsibleSidebar/NLAnimatedTour', () => ({
    __esModule: true,
    default: { drive: jest.fn() }
}));

const renderContent = (text, startNLSearch = jest.fn()) => {
    render(
        <NLSidebarContent
            hintOnClick={jest.fn()}
            text={text}
            setText={jest.fn()}
            startNLSearch={startNLSearch}
            data={[]}
            cancelQuery={jest.fn()} />
    );
    return { startNLSearch, textarea: screen.getByPlaceholderText(/Type a question/) };
};

describe('NLSidebarContent smart-assist-input Enter key', () => {
    it('submits the search when Enter is pressed and prevents a newline', () => {
        const { startNLSearch, textarea } = renderContent('Who got the most grants?');
        // fireEvent returns false when preventDefault was called
        const notPrevented = fireEvent.keyDown(textarea, { key: 'Enter' });

        expect(notPrevented).toBe(false);
        expect(startNLSearch).toHaveBeenCalledTimes(1);
    });

    it('inserts a newline instead of submitting on Shift+Enter', () => {
        const { startNLSearch, textarea } = renderContent('Who got the most grants?');
        const notPrevented = fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });

        expect(notPrevented).toBe(true);
        expect(startNLSearch).not.toHaveBeenCalled();
    });

    it.each([
        ['empty', ''],
        ['whitespace-only', '   ']
    ])('does not submit an %s prompt', (name, text) => {
        const { startNLSearch, textarea } = renderContent(text);
        fireEvent.keyDown(textarea, { key: 'Enter' });
        expect(startNLSearch).not.toHaveBeenCalled();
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
