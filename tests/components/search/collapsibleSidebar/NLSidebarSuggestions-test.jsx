/**
 * @jest-environment jsdom
 *
 * NLSidebarSuggestions-test.jsx
 */

import React from 'react';
import { fireEvent } from '@testing-library/react';
import { render, screen } from '../../../testResources/test-utils';
import NLSidebarSuggestions from '../../../../src/js/components/search/collapsibleSidebar/NLSidebarSuggestions';
import NLSidebarMessage from '../../../../src/js/components/search/collapsibleSidebar/NLSidebarMessage';

const suggestions = ['Federal funding for DC in 2025', 'Federal funding for Wyoming in 2025'];

describe('NLSidebarSuggestions', () => {
    it('renders nothing without suggestions', () => {
        const { container } = render(<NLSidebarSuggestions suggestions={[]} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('renders each suggestion as a button and reports the one clicked', () => {
        const onSelect = jest.fn();
        render(<NLSidebarSuggestions suggestions={suggestions} onSelect={onSelect} />);

        expect(screen.getAllByRole('button')).toHaveLength(2);
        fireEvent.click(screen.getByText(suggestions[1]));
        expect(onSelect).toHaveBeenCalledTimes(1);
        expect(onSelect).toHaveBeenCalledWith(suggestions[1]);
    });

    it('exposes the suggestions as a list named by the header', () => {
        render(<NLSidebarMessage
            operation="fallback"
            variant="unsupported"
            header="Instead, try:"
            suggestions={suggestions} />);

        expect(screen.getByRole('list', { name: 'Instead, try:' })).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('keeps the picked button mounted so focus is not lost', () => {
        const { rerender } = render(<NLSidebarSuggestions suggestions={suggestions} onSelect={jest.fn()} />);
        const button = screen.getByText(suggestions[0]).closest('button');
        button.focus();
        rerender(<NLSidebarSuggestions suggestions={suggestions} selected={suggestions[0]} onSelect={jest.fn()} />);

        expect(screen.getByText(suggestions[0]).closest('button')).toBe(button);
        expect(button).toHaveFocus();
    });

    it('shows only the selected suggestion, highlighted and disabled', () => {
        const onSelect = jest.fn();
        render(<NLSidebarSuggestions suggestions={suggestions} selected={suggestions[0]} onSelect={onSelect} />);

        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(1);
        expect(buttons[0]).toHaveClass('selected');
        expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
        expect(buttons[0]).toHaveAttribute('aria-disabled', 'true');
        expect(screen.queryByText(suggestions[1])).not.toBeInTheDocument();
        fireEvent.click(buttons[0]);
        expect(onSelect).not.toHaveBeenCalled();
    });
});

describe('NLSidebarMessage with suggestions', () => {
    const base = { operation: 'fallback', variant: 'unsupported', label: 'Out of scope label' };

    it('keeps the out of scope box when there are no suggestions', () => {
        render(<NLSidebarMessage {...base} header="Header" suggestions={[]} />);

        expect(screen.getByText('Out of scope')).toBeInTheDocument();
        expect(screen.getByText('Out of scope label')).toBeInTheDocument();
        expect(screen.queryByText('Header')).not.toBeInTheDocument();
    });

    it('shows just the header and the suggestions when there are some', () => {
        const onSuggestionClick = jest.fn();
        render(<NLSidebarMessage
            {...base}
            header="Smart Assist can't compare. Instead, try:"
            suggestions={suggestions}
            onSuggestionClick={onSuggestionClick} />);

        expect(screen.queryByText('Out of scope')).not.toBeInTheDocument();
        expect(screen.getByText("Smart Assist can't compare. Instead, try:")).toBeInTheDocument();
        fireEvent.click(screen.getByText(suggestions[0]));
        expect(onSuggestionClick).toHaveBeenCalledWith(suggestions[0]);
    });
});
