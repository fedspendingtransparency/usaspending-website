/**
 * @jest-environment jsdom
 */

import React from 'react';
import { MemoryRouter } from 'react-router';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import NLFeedback from 'components/search/collapsibleSidebar/NLFeedback';

jest.mock('@fortawesome/react-fontawesome', () => ({
    FontAwesomeIcon: ({ icon }) => <svg data-testid="icon" data-icon={icon.join(' ')} />
}));

const renderComponent = () => render(
    <MemoryRouter>
        <NLFeedback />
    </MemoryRouter>
);

describe('NLFeedback', () => {
    it('renders both feedback buttons unpressed with no thank-you message', () => {
        renderComponent();

        expect(screen.getByText('Was this response helpful?')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Was helpful' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Was not helpful' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.queryByText(/Thank you for your response/)).not.toBeInTheDocument();
    });

    it('keeps an empty live region mounted before a response', () => {
        renderComponent();

        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('marks "Helpful" pressed, switches to the solid icon, and shows the thank-you message', async () => {
        const user = userEvent.setup();
        renderComponent();

        await user.click(screen.getByRole('button', { name: 'Was helpful' }));

        expect(screen.getByRole('button', { name: 'Was helpful' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Was not helpful' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getAllByTestId('icon')[0]).toHaveAttribute('data-icon', 'fas thumbs-up');
        expect(screen.getByRole('status')).toHaveTextContent(/Thank you for your response/);
        expect(screen.getByRole('link', { name: 'this brief 3-question survey.' })).toBeInTheDocument();
    });

    it('moves the pressed state when the other button is clicked', async () => {
        const user = userEvent.setup();
        renderComponent();

        await user.click(screen.getByRole('button', { name: 'Was helpful' }));
        await user.click(screen.getByRole('button', { name: 'Was not helpful' }));

        expect(screen.getByRole('button', { name: 'Was helpful' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Was not helpful' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getAllByTestId('icon')[1]).toHaveAttribute('data-icon', 'fas thumbs-down');
    });

    it('is operable with the keyboard', async () => {
        const user = userEvent.setup();
        renderComponent();

        await user.tab();
        await user.tab();
        await user.keyboard('{Enter}');

        expect(screen.getByRole('button', { name: 'Was not helpful' })).toHaveAttribute('aria-pressed', 'true');
    });
});
