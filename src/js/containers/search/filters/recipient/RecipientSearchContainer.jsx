/**
 * RecipientSearchContainer.jsx
 * Created by michaelbray on 2/16/17.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { updateSelectedRecipients } from '../../../../redux/actions/search/searchFilterActions';
import replaceString from '../../../../helpers/replaceString';
import AutocompleteWithCheckboxList from
    '../../../../components/sharedComponents/autocomplete/AutocompleteWithCheckboxList';
import ShownValue from '../../../../components/search/filters/ShownValue';
import useFetchRecipientAutocomplete, { MAX_RECIPIENTS, MIN_SEARCH_LENGTH } from './useFetchRecipientAutocomplete';

const SEARCH_DEBOUNCE_MS = 1000;
const NO_RECIPIENTS = [];

// results can carry the name as `name` or as `recipient_name`
const getRecipientName = (recipient) => (recipient.name ? recipient.name : recipient.recipient_name);

const RecipientSearchContainer = () => {
    // searchString follows the input as it is typed; searchTerm is the same text after the debounce, and is what is searched
    const [searchString, setSearchString] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const {
        recipientResults, recipientError, isLoadingRecipients, recipientsSuccess
    } = useFetchRecipientAutocomplete(searchTerm);

    const recipients = recipientResults?.recipients ?? NO_RECIPIENTS;
    const maxRecipients = recipientResults?.count === MAX_RECIPIENTS;
    const errorMessage = recipientError ? recipientError.message : '';
    // the last search is the one for the text in the box, it finished, and it found nothing
    const isSearchable = searchTerm.trim().length >= MIN_SEARCH_LENGTH;
    const noResults = isSearchable && recipientsSuccess && !isLoadingRecipients && !recipientResults?.count;

    const selectedRecipients = useSelector((state) => state.filters.selectedRecipients);
    const dispatch = useDispatch();

    // Recipients that are already selected come first, then the rest, each group alphabetical. Worked out when a new
    // list arrives, not on every selection, so a recipient does not jump to the top the moment it is checked.
    const pinnedRecipients = useMemo(() => {
        const isSelected = (recipient) => (
            selectedRecipients.includes(getRecipientName(recipient)) ||
            Boolean(recipient.uei && selectedRecipients.includes(recipient.uei))
        );
        return [
            ...recipients.filter(isSelected),
            ...recipients.filter((recipient) => !isSelected(recipient))
        ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [recipients]);

    const timeoutRef = useRef(null);

    // a pending debounce must not fire after the filter is gone
    useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

    const maxRecipientTitle = `Only ${MAX_RECIPIENTS} recipients can be displayed at once`;
    const maxRecipientText = 'Please use the search bar to narrow your search and find additional recipients.';
    const highlightText = (text) => replaceString(text, searchString, 'bold-highlight');

    const toggleRecipient = ({ value }) => {
        let isUei = false;
        if (
            value.uei && searchString.length > 2 &&
            value.uei?.includes(searchString.toUpperCase())
        ) {
            dispatch(updateSelectedRecipients(value.uei));
            isUei = true;
        }
        else {
            dispatch(updateSelectedRecipients(value.name));
        }

        const updatedSelected = selectedRecipients.toArray();
        if (
            selectedRecipients?.size > 0 &&
            selectedRecipients.includes(isUei ? value.uei : value.name)
        ) {
            updatedSelected.filter((rep) => rep === (isUei ? value.uei : value.name));
        }
        else {
            updatedSelected.push(isUei ? value.uei : value.name);
        }
    };

    const handleSearchClear = () => {
        window.clearTimeout(timeoutRef.current);
        setSearchString('');
        setSearchTerm('');
    };

    const handleTextInputChange = (e) => {
        const { value } = e.target;
        // no text means no list: clear it now instead of showing the old results for the length of the debounce
        if (value.trim() === '') {
            handleSearchClear();
            return;
        }

        window.clearTimeout(timeoutRef.current);
        setSearchString(value);
        timeoutRef.current = window.setTimeout(() => {
            setSearchTerm(value);
        }, SEARCH_DEBOUNCE_MS);
    };

    const handleClearAll = () => {
        selectedRecipients.forEach((recipient) => {
            dispatch(updateSelectedRecipients(recipient));
        });

        handleSearchClear();
    };

    const getMaxRecipientsText = () => {
        if (maxRecipients) {
            return (
                <div className="recipient-filter-message-container">
                    <div className="find-recipients-text label">
                        {maxRecipientTitle}
                    </div>
                    <div className="find-recipients-text content">
                        {maxRecipientText}
                    </div>
                </div>
            );
        }

        return null;
    };

    const getFormattedName = (recipient) => {
        if (recipient.uei && recipient.uei?.includes(searchString.toUpperCase())) {
            return (
                <div className="recipient-checkbox__uei">
                    <span>UEI: </span>
                    {highlightText(recipient.uei)}
                    <div className="secondary-label__name-container">
                        {highlightText(recipient.name ? recipient.name : recipient.recipient_name)}
                    </div>
                </div>
            );
        }

        return highlightText(recipient.name ? recipient.name : recipient.recipient_name);
    };

    const formatedRecipientFilters = () => {
        return pinnedRecipients.map((recipient) => ({
            name: getFormattedName(recipient),
            value: {
                name: getRecipientName(recipient),
                uei: recipient.uei
            },
            key: recipient.uei ? `UEI-${recipient.uei}` : `Name-${recipient.id}`
        }));
    };

    const toggleAll = (selectAll) => {
        const selectedList = selectedRecipients.toArray();
        if (selectAll) {
            const currentlyChecked = selectedList;
            recipients.forEach((rep) => {
                const name = getRecipientName(rep);
                if (!currentlyChecked.includes(name)) {
                    // do not update currently checked
                    // only new checked.
                    dispatch(updateSelectedRecipients(name));
                    currentlyChecked.push(name);
                }
            });
        }
        else {
            selectedRecipients.forEach((rep) => {
                dispatch(updateSelectedRecipients(rep));
            });
        }
    };

    return (
        <div className="recipient-filter">
            <AutocompleteWithCheckboxList
                filterType="Recipients"
                limit={MAX_RECIPIENTS}
                handleTextInputChange={handleTextInputChange}
                onSearchClear={handleSearchClear}
                onClearAll={handleClearAll}
                searchString={searchString}
                filters={formatedRecipientFilters()}
                selectedFilters={selectedRecipients}
                toggleSingleFilter={toggleRecipient}
                toggleAll={toggleAll}
                noResults={noResults}
                additionalText={getMaxRecipientsText()}
                isLoading={isLoadingRecipients}
                errorMessage={errorMessage}
                searchId="recipient-autocomplete-input" />

            <div className="selected-filters" role="status">
                {selectedRecipients.map((rec) => (
                    <ShownValue
                        label={rec}
                        key={rec}
                        removeValue={() => dispatch(updateSelectedRecipients(rec))} />
                ))}
            </div>
        </div>
    );
};

export default RecipientSearchContainer;
