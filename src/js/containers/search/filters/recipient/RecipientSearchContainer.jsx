/**
 * RecipientSearchContainer.jsx
 * Created by michaelbray on 2/16/17.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { updateSelectedRecipients } from '../../../../redux/actions/search/searchFilterActions';
import replaceString from '../../../../helpers/replaceString';
import AutocompleteWithCheckboxList from
    '../../../../components/sharedComponents/autocomplete/AutocompleteWithCheckboxList';
import ShownValue from '../../../../components/search/filters/ShownValue';
import useFetchRecipientAutocomplete, { MAX_RECIPIENTS } from './useFetchRecipientAutocomplete';

const SEARCH_DEBOUNCE_MS = 1000;

const RecipientSearchContainer = () => {
    // searchString follows the input as it is typed; searchTerm is the same text after the debounce, and is what is searched
    const [searchString, setSearchString] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const {
        recipients, maxRecipients, noResults, isLoading, errorMessage
    } = useFetchRecipientAutocomplete(searchTerm);

    const selectedRecipients = useSelector((state) => state.filters.selectedRecipients);
    const dispatch = useDispatch();

    const timeoutRef = useRef(null);

    // a pending debounce must not fire after the filter is gone
    useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

    const maxRecipientsAllowed = MAX_RECIPIENTS;
    const maxRecipientTitle = `Only ${maxRecipientsAllowed} recipients can be displayed at once`;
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

    const handleTextInputChange = (e) => {
        const { value } = e.target;
        window.clearTimeout(timeoutRef.current);
        setSearchString(value);
        timeoutRef.current = window.setTimeout(() => {
            setSearchTerm(value);
        }, SEARCH_DEBOUNCE_MS);
    };

    const handleSearchClear = () => {
        window.clearTimeout(timeoutRef.current);
        setSearchString('');
        setSearchTerm('');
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
        return recipients.map((recipient) => ({
            name: getFormattedName(recipient),
            value: {
                name: recipient.name ? recipient.name : recipient.recipient_name,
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
                if (!currentlyChecked.includes(rep.recipient_name)) {
                    // do not update currently checked
                    // only new checked.
                    dispatch(updateSelectedRecipients(rep.recipient_name));
                    currentlyChecked.push(rep.recipient_name);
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
                limit={maxRecipientsAllowed}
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
                isLoading={isLoading}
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
