/**
 * @jest-environment jsdom
 *
 * AgencyListContainer-test.jsx
 */

import React from 'react';
import { render, act } from '@testing-library/react';

import AgencyListContainer from 'containers/search/filters/agencyList/AgencyListContainer';
import useAgencyAutocomplete from 'containers/search/filters/agencyList/useAgencyAutocomplete';
import Autocomplete from 'components/sharedComponents/autocomplete/Autocomplete';

jest.mock('containers/search/filters/agencyList/useAgencyAutocomplete', () => ({
    __esModule: true,
    default: jest.fn()
}));

jest.mock('components/sharedComponents/autocomplete/Autocomplete', () => ({
    __esModule: true,
    default: jest.fn(() => null)
}));

const agencies = [
    { title: 'Department of Defense (DOD)', data: { id: 1, agencyType: 'toptier' } },
    { title: 'Defense Logistics Agency (DLA)', data: { id: 2, agencyType: 'subtier' } }
];

const selectedAgencies = new Set(['3_toptier']);

const lastAutocompleteProps = () => {
    const { calls } = Autocomplete.mock;
    return calls[calls.length - 1][0];
};

const typeText = (value) => {
    act(() => {
        lastAutocompleteProps().handleTextInput({ target: { value } });
    });
};

const advance = (ms) => {
    act(() => {
        jest.advanceTimersByTime(ms);
    });
};

const renderContainer = (props = {}) => render(
    <AgencyListContainer
        agencyType="Awarding"
        toggleAgency={jest.fn()}
        selectedAgencies={selectedAgencies}
        {...props} />
);

describe('AgencyListContainer', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.useFakeTimers();
        useAgencyAutocomplete.mockReturnValue({ agencies, noResults: false });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('renders the Autocomplete with a label based on the agency type', () => {
        renderContainer({ agencyType: 'Funding' });

        expect(lastAutocompleteProps().label).toBe('Funding Agency');
    });

    it('passes the agency type, empty search text and selected agencies to the hook', () => {
        renderContainer();

        expect(useAgencyAutocomplete).toHaveBeenLastCalledWith('Awarding', '', selectedAgencies);
    });

    it('passes the hook agencies to the Autocomplete as values', () => {
        renderContainer();

        expect(lastAutocompleteProps().values).toEqual(agencies);
        expect(lastAutocompleteProps().noResults).toBe(false);
    });

    it('passes noResults from the hook to the Autocomplete', () => {
        useAgencyAutocomplete.mockReturnValue({ agencies: [], noResults: true });
        renderContainer();

        expect(lastAutocompleteProps().noResults).toBe(true);
    });

    describe('typing', () => {
        it('does not update the hook search text until 300ms after the last keystroke', () => {
            renderContainer();

            typeText('def');
            advance(299);

            expect(useAgencyAutocomplete).not.toHaveBeenCalledWith(
                'Awarding', 'def', selectedAgencies
            );

            advance(1);

            expect(useAgencyAutocomplete).toHaveBeenLastCalledWith(
                'Awarding', 'def', selectedAgencies
            );
        });

        it('debounces rapid keystrokes and only searches for the last value', () => {
            renderContainer();

            typeText('def');
            advance(200);
            typeText('defe');
            advance(300);

            expect(useAgencyAutocomplete).toHaveBeenLastCalledWith(
                'Awarding', 'defe', selectedAgencies
            );
            expect(useAgencyAutocomplete).not.toHaveBeenCalledWith(
                'Awarding', 'def', selectedAgencies
            );
        });

        it('hides suggestions and noResults immediately while typing, then restores them', () => {
            useAgencyAutocomplete.mockReturnValue({ agencies, noResults: true });
            renderContainer();

            typeText('def');

            expect(lastAutocompleteProps().values).toEqual([]);
            expect(lastAutocompleteProps().noResults).toBe(false);

            advance(300);

            expect(lastAutocompleteProps().values).toEqual(agencies);
            expect(lastAutocompleteProps().noResults).toBe(true);
        });
    });

    describe('selecting', () => {
        it('calls toggleAgency with the agency and validity', () => {
            const toggleAgency = jest.fn();
            renderContainer({ toggleAgency });

            act(() => {
                lastAutocompleteProps().onSelect(agencies[0].data, true);
            });

            expect(toggleAgency).toHaveBeenCalledWith(agencies[0].data, true);
        });

        it('hides the suggestions after a selection', () => {
            renderContainer();

            act(() => {
                lastAutocompleteProps().onSelect(agencies[0].data, true);
            });

            expect(lastAutocompleteProps().values).toEqual([]);
        });
    });

    describe('clearAutocompleteSuggestions', () => {
        it('hides the suggestions and noResults', () => {
            useAgencyAutocomplete.mockReturnValue({ agencies, noResults: true });
            renderContainer();

            act(() => {
                lastAutocompleteProps().clearAutocompleteSuggestions();
            });

            expect(lastAutocompleteProps().values).toEqual([]);
            expect(lastAutocompleteProps().noResults).toBe(false);
        });
    });
});
