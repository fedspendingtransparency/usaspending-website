/**
 * @jest-environment jsdom
 *
 * BreakdownDropdown-test.jsx
 */

import React from 'react';
import userEvent from '@testing-library/user-event';
// eslint-disable-next-line import/no-unresolved
import { render, screen, within, fireEvent } from 'test-utils';
import BreakdownDropdown from 'components/explorer/detail/visualization/toolbar/BreakdownDropdown';
import { dropdownScopes } from 'dataMapping/explorer/dropdownScopes';

// the real icons download an SVG sprite over XHR (iconSingleton), which fails in jsdom
jest.mock('components/sharedComponents/icons/Icons', () => ({
    BudgetFunction: () => null,
    FederalAccount: () => null,
    ProgramActivity: () => null,
    ObjectClass: () => null,
    Recipient: () => null,
    Award: () => null,
    Agency: () => null
}));

const defaultProps = {
    isRoot: true,
    root: 'agency',
    active: { within: 'root', subdivision: 'agency' },
    trail: [{ within: 'root', subdivision: 'agency' }],
    changeSubdivisionType: jest.fn(),
    changeView: jest.fn(),
    viewType: 'treemap'
};

const federalAccountLevel = {
    isRoot: false,
    active: { within: 'agency', subdivision: 'federal_account' },
    trail: [
        { within: 'root', subdivision: 'agency' },
        { within: 'agency', subdivision: 'federal_account' }
    ]
};

const setup = (props = {}) => {
    const user = userEvent.setup();
    render(<BreakdownDropdown {...defaultProps} {...props} />);
    return user;
};

// the toggle button shows the label of the active subdivision
const openMenu = async (user, activeLabel) => {
    await user.click(screen.getByText(activeLabel).closest('button'));
    return screen.getByRole('list');
};

// read only the label element so any icon markup stays out of the assertion
const optionLabels = (menu) => within(menu)
    .getAllByRole('listitem')
    .map((li) => li.querySelector('.dropdown-option__label').textContent.trim());

describe('BreakdownDropdown', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('is collapsed by default', () => {
        setup();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('lists the three root scopes at the root level', async () => {
        const user = setup();
        const menu = await openMenu(user, 'Agency');
        expect(optionLabels(menu)).toEqual(['Budget Function', 'Agency', 'Object Class']);
    });

    it('lists only scopes at or below the last filter when not at the root', async () => {
        const user = setup(federalAccountLevel);
        const menu = await openMenu(user, 'Federal Account');
        expect(optionLabels(menu)).toEqual(['Federal Account', 'Object Class', 'Recipient', 'Award']);
    });

    it('calls changeSubdivisionType and closes when picking an option below the root', async () => {
        const user = setup(federalAccountLevel);
        const menu = await openMenu(user, 'Federal Account');
        await user.click(within(menu).getByText('Recipient').closest('button'));
        expect(defaultProps.changeSubdivisionType).toHaveBeenCalledWith('recipient');
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('closes when clicking outside', async () => {
        const user = setup();
        await openMenu(user, 'Agency');
        // the component listens for mousedown, not click
        fireEvent.mouseDown(document.body);
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('never mutates the shared dropdownScopes mapping', async () => {
        const before = JSON.stringify(dropdownScopes);
        const user = setup({
            isRoot: false,
            active: { within: 'agency', subdivision: 'agency' },
            trail: [
                { within: 'root', subdivision: 'agency' },
                { within: 'agency', subdivision: 'agency' }
            ]
        });
        await openMenu(user, 'Agency');
        expect(JSON.stringify(dropdownScopes)).toBe(before);
    });
});
