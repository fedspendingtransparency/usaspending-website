/**
 * @jest-environment jsdom
 *
 * RecipientSearchContainer-test.jsx
 * Created by Nick Torres 12/29/2026
 */

import React from 'react';
import { createStore } from 'redux';
import { act } from '@testing-library/react';
import { updateSelectedRecipients } from 'redux/actions/search/searchFilterActions';

import reducer from 'redux/reducers/index';
import { render } from '../../../../testResources/test-utils';
import RecipientSearchContainer from 'containers/search/filters/recipient/RecipientSearchContainer';
import AutocompleteWithCheckboxList from 'components/sharedComponents/autocomplete/AutocompleteWithCheckboxList';
import useFetchRecipientAutocomplete from 'containers/search/filters/recipient/useFetchRecipientAutocomplete';

jest.mock('components/sharedComponents/autocomplete/AutocompleteWithCheckboxList', () => jest.fn(() => null));
jest.mock('containers/search/filters/recipient/useFetchRecipientAutocomplete', () => ({
    __esModule: true,
    MAX_RECIPIENTS: 500,
    MIN_SEARCH_LENGTH: 3,
    default: jest.fn()
}));

const lastProps = () => {
    const { calls } = AutocompleteWithCheckboxList.mock;
    return calls[calls.length - 1][0];
};

// what the hook returns before anything has been searched
const hookResult = {
    recipientResults: undefined,
    recipientError: null,
    isLoadingRecipients: false,
    recipientsSuccess: false
};

const withResults = (recipients, count = recipients.length) => ({
    ...hookResult,
    recipientResults: { recipients, count },
    recipientsSuccess: true
});

const setup = (selected = []) => {
    const store = createStore(reducer);
    selected.forEach((recipient) => store.dispatch(updateSelectedRecipients(recipient)));
    render(<RecipientSearchContainer />, { store });
    return store;
};

const recipientsList = [
    { id: 1, name: 'Alpha LLC', uei: 'AAA111' },
    { id: 2, name: 'Beta Inc', uei: 'BBB222' },
    { id: 3, recipient_name: 'Gamma Co' }
];

describe('RecipientSearchContainer', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.useFakeTimers();
        useFetchRecipientAutocomplete.mockReturnValue(hookResult);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('starts with nothing searched', () => {
        setup();

        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('');
        expect(lastProps()).toEqual(expect.objectContaining({
            searchString: '',
            isLoading: false,
            noResults: false,
            errorMessage: '',
            limit: 500
        }));
    });

    it('shows what is typed right away, but searches only after the 1 second debounce', () => {
        setup();

        act(() => {
            lastProps().handleTextInputChange({ target: { value: 'tex' } });
            lastProps().handleTextInputChange({ target: { value: 'texas' } });
        });
        expect(lastProps().searchString).toBe('texas');

        act(() => (jest.advanceTimersByTime(999)));
        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('');

        act(() => (jest.advanceTimersByTime(1)));
        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('texas');
    });

    it('does not search a term that was replaced before the debounce finished', () => {
        setup();

        act(() => {
            lastProps().handleTextInputChange({ target: { value: 'first' } });
            jest.advanceTimersByTime(500);
            lastProps().handleTextInputChange({ target: { value: 'second' } });
            jest.advanceTimersByTime(1000);
        });

        expect(useFetchRecipientAutocomplete).not.toHaveBeenCalledWith('first');
        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('second');
    });

    it('clearing the search clears the text and the searched term, and cancels a pending search', () => {
        setup();

        act(() => {
            lastProps().handleTextInputChange({ target: { value: 'texas' } });
            jest.advanceTimersByTime(1000);
        });
        act(() => {
            lastProps().handleTextInputChange({ target: { value: 'texasx' } });
        });
        act(() => {
            lastProps().onSearchClear();
            jest.advanceTimersByTime(2000);
        });

        expect(lastProps().searchString).toBe('');
        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('');
        expect(useFetchRecipientAutocomplete).not.toHaveBeenCalledWith('texasx');
    });

    it('passes the loading, empty and error states, and the recipients, from the hook to the list', () => {
        useFetchRecipientAutocomplete.mockReturnValue({
            recipientResults: {
                recipients: [
                    { id: 1, name: 'Alpha LLC', uei: 'AAA111' },
                    { id: 2, recipient_name: 'Beta Inc' }
                ],
                count: 500
            },
            recipientError: new Error('boom'),
            isLoadingRecipients: true,
            recipientsSuccess: false
        });
        setup();

        const props = lastProps();
        expect(props.isLoading).toBe(true);
        expect(props.errorMessage).toBe('boom');
        expect(props.filters.map((f) => f.key)).toEqual(['UEI-AAA111', 'Name-2']);
        expect(props.filters.map((f) => f.value)).toEqual([
            { name: 'Alpha LLC', uei: 'AAA111' },
            { name: 'Beta Inc', uei: undefined }
        ]);
        expect(props.additionalText).not.toBeNull();
    });

    it('shows no extra text unless the maximum number of recipients came back', () => {
        useFetchRecipientAutocomplete.mockReturnValue(withResults(recipientsList.slice(0, 2), 2));
        setup();
        expect(lastProps().additionalText).toBeNull();
    });

    describe('no results', () => {
        const typeAndSearch = (text) => act(() => {
            lastProps().handleTextInputChange({ target: { value: text } });
            jest.advanceTimersByTime(1000);
        });

        it('is shown when a finished search for the text in the box found nothing', () => {
            useFetchRecipientAutocomplete.mockReturnValue(withResults([], 0));
            setup();
            typeAndSearch('zzz');

            expect(lastProps().noResults).toBe(true);
        });

        it('is not shown before anything has been searched', () => {
            useFetchRecipientAutocomplete.mockReturnValue(withResults([], 0));
            setup();

            expect(lastProps().noResults).toBe(false);
        });

        it('is not shown while the search is still loading', () => {
            useFetchRecipientAutocomplete.mockReturnValue({ ...withResults([], 0), isLoadingRecipients: true });
            setup();
            typeAndSearch('zzz');

            expect(lastProps().noResults).toBe(false);
        });

        it('is not shown when the text is too short to search', () => {
            useFetchRecipientAutocomplete.mockReturnValue(withResults([], 0));
            setup();
            typeAndSearch('zz');

            expect(lastProps().noResults).toBe(false);
        });

        it('is not shown when the search found recipients', () => {
            useFetchRecipientAutocomplete.mockReturnValue(withResults(recipientsList));
            setup();
            typeAndSearch('alpha');

            expect(lastProps().noResults).toBe(false);
        });
    });

    it('clears the list as soon as the input is emptied, without waiting for the debounce', () => {
        setup();

        act(() => {
            lastProps().handleTextInputChange({ target: { value: 'texas' } });
            jest.advanceTimersByTime(1000);
        });
        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('texas');

        act(() => {
            lastProps().handleTextInputChange({ target: { value: '' } });
        });

        expect(lastProps().searchString).toBe('');
        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('');
    });

    it('treats an input of only spaces as empty, clearing the list at once', () => {
        setup();

        act(() => {
            lastProps().handleTextInputChange({ target: { value: 'texas' } });
            jest.advanceTimersByTime(1000);
        });
        act(() => {
            lastProps().handleTextInputChange({ target: { value: '   ' } });
        });

        expect(lastProps().searchString).toBe('');
        expect(useFetchRecipientAutocomplete).toHaveBeenLastCalledWith('');
    });

    describe('selected recipients', () => {
        beforeEach(() => {
            useFetchRecipientAutocomplete.mockReturnValue(withResults(recipientsList));
        });

        const keys = () => lastProps().filters.map((filter) => filter.key);

        it('lists the recipients in the order they came in when none are selected', () => {
            setup();
            expect(keys()).toEqual(['UEI-AAA111', 'UEI-BBB222', 'Name-3']);
        });

        it('puts selected recipients first, keeping each group in order', () => {
            setup(['Gamma Co', 'Beta Inc']);
            expect(keys()).toEqual(['UEI-BBB222', 'Name-3', 'UEI-AAA111']);
        });

        it('treats a recipient selected by UEI as selected', () => {
            setup(['BBB222']);
            expect(keys()).toEqual(['UEI-BBB222', 'UEI-AAA111', 'Name-3']);
        });

        it('does not move a recipient to the top the moment it is selected', () => {
            const store = setup();

            act(() => {
                store.dispatch(updateSelectedRecipients('Gamma Co'));
            });

            expect(keys()).toEqual(['UEI-AAA111', 'UEI-BBB222', 'Name-3']);
        });

        it('selects every recipient on select all, whichever field holds the name', () => {
            const store = setup();

            act(() => {
                lastProps().toggleAll(true);
            });

            const selected = store.getState().filters.selectedRecipients.toArray();
            expect(selected.sort()).toEqual(['Alpha LLC', 'Beta Inc', 'Gamma Co']);
            expect(selected).not.toContain(undefined);
        });

        it('does not select a recipient again on select all if it is already selected', () => {
            const store = setup(['Beta Inc']);

            act(() => {
                lastProps().toggleAll(true);
            });

            expect(store.getState().filters.selectedRecipients.toArray().sort())
                .toEqual(['Alpha LLC', 'Beta Inc', 'Gamma Co']);
        });
    });
});
