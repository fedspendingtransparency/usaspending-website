/**
 * MobileDropdownItem-test.jsx
 */

import React from 'react';
import { screen } from '@testing-library/react';
import { render } from '@test-utils';
import MobileDropdownItem from 'components/sharedComponents/megaMenu/mobile/MobileDropdownItem';
import {
    spendingOptions,
    profileOptions,
    section1Options,
    section2Options,
    section3Options
} from '../../../../src/config/megaMenu/megaMenuOptions';

jest.mock('@fortawesome/react-fontawesome', () => ({
    // eslint-disable-next-line react/prop-types
    FontAwesomeIcon: ({ icon }) => <span data-testid="fa-icon" data-icon={icon} />
}));

beforeAll(() => {
    // react-router's Link prefetch="viewport" relies on IntersectionObserver
    global.IntersectionObserver = class {
        observe() {}

        unobserve() {}

        disconnect() {}
    };
});

const renderItem = (section2Items) => render(
    <MobileDropdownItem
        title="Explore the Data"
        type="secondary"
        index={1}
        section1Items={spendingOptions}
        section2Items={section2Items}
        section3Items={[]}
        section1Options={section1Options}
        section2Options={section2Options}
        section3Options={section3Options}
        hideMobileNav={jest.fn()} />
);

describe('MobileDropdownItem section 2 items', () => {
    it('renders an icon for each profile option', () => {
        renderItem(profileOptions);
        profileOptions.forEach((option) => {
            const label = screen.getByText(option.label);
            const icon = label.closest('a').querySelector('[data-testid="fa-icon"]');
            expect(icon).toHaveAttribute('data-icon', option.icon);
        });
    });

    it('does not render an icon wrapper or drop the indent for items without icons', () => {
        const { container } = renderItem([
            { label: 'No Icon', description: 'Plain item', url: '/plain' }
        ]);
        const link = screen.getByText('No Icon').closest('a');
        expect(link.querySelector('.mobile-dropdown__section-icon')).toBeNull();
        expect(link.closest('li')).toHaveClass('mobile-dropdown__section');
        expect(container.querySelectorAll('li.mobile-dropdown__section').length).toBe(1);
    });

    it('omits the indent class for items with icons', () => {
        renderItem(profileOptions);
        const li = screen.getByText(profileOptions[0].label).closest('li');
        expect(li).not.toHaveClass('mobile-dropdown__section');
    });
});
