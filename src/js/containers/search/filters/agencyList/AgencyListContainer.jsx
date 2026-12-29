/**
* AgencyListContainer.jsx
* Created by Emily Gullo 12/23/2016
**/

import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import Autocomplete from 'components/sharedComponents/autocomplete/Autocomplete';
import { autocompletePlaceholder } from "helpers/search/filterCheckboxHelper";
import useAgencyAutocomplete from './useAgencyAutocomplete';

const propTypes = {
    toggleAgency: PropTypes.func,
    selectedAgencies: PropTypes.object,
    agencyType: PropTypes.string
};

const AgencyListContainer = ({
    toggleAgency,
    selectedAgencies,
    agencyType
}) => {
    // debounced search text that drives the query
    const [searchText, setSearchText] = useState('');
    // true when suggestions should be hidden (user is typing, or has just selected)
    const [dismissed, setDismissed] = useState(false);
    const timeoutRef = useRef(null);

    const { agencies, noResults } = useAgencyAutocomplete(agencyType, searchText, selectedAgencies);

    // don't let a pending debounce fire after unmount
    useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

    const clearAutocompleteSuggestions = () => {
        setDismissed(true);
    };

    const handleTextInput = (agencyInput) => {
        // Hide existing agencies to ensure user can't select an old or existing one
        setDismissed(true);

        // Grab input, clear any exiting timeout
        const input = agencyInput.target.value;
        window.clearTimeout(timeoutRef.current);

        // Perform search if user doesn't type again for 300ms
        timeoutRef.current = window.setTimeout(() => {
            setSearchText(input);
            setDismissed(false);
        }, 300);
    };

    const onSelect = (agency, valid) => {
        // Pass selected agency to parent toggleAgency method, adding agencyType to method call
        toggleAgency(agency, valid);

        // Clear Autocomplete results
        setDismissed(true);
    };

    return (
        <Autocomplete
            values={dismissed ? [] : agencies}
            handleTextInput={handleTextInput}
            onSelect={onSelect}
            placeholder={autocompletePlaceholder}
            label={`${agencyType} Agency`}
            clearAutocompleteSuggestions={clearAutocompleteSuggestions}
            noResults={!dismissed && noResults} />
    );
};

AgencyListContainer.propTypes = propTypes;
export default AgencyListContainer;
