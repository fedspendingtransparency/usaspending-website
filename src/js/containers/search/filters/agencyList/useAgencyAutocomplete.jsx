import { useCallback } from 'react';
import { useQuery } from "@tanstack/react-query";
import { filter, sortBy, slice, concat } from 'lodash-es';
import { Search } from 'js-search';

import { fetchAwardingAgencies, fetchFundingAgencies } from 'helpers/searchHelper';

const isFema = (searchString) => ['fem', 'fema'].includes(searchString.toLowerCase());

// Format results of search for use in Autocomplete component
const parseAutocompleteAgencies = (results, searchString, selectedAgencies) => {
    let agencies = [];

    results.forEach((item) => {
        let subAbbreviation = '';
        let topAbbreviation = '';
        if (item.subtier_agency.abbreviation) {
            subAbbreviation = `(${item.subtier_agency.abbreviation})`;
        }
        if (item.toptier_agency.abbreviation) {
            topAbbreviation = `(${item.toptier_agency.abbreviation})`;
        }

        // Only push items if they are not in selectedAgencies
        if (item.toptier_flag) {
            if (
                selectedAgencies.size === 0 ||
                !selectedAgencies.has(`${item.id}_toptier`)
            ) {
                agencies.push({
                    title: `${item.subtier_agency.name} ${topAbbreviation}`,
                    data: Object.assign({}, item, {
                        agencyType: 'toptier'
                    })
                });
            }
        }
        else if (
            selectedAgencies.size === 0 ||
            !selectedAgencies.has(`${item.id}_subtier`)
        ) {
            agencies.push({
                title: `${item.subtier_agency.name} ${subAbbreviation}`,
                subtitle: `Sub-Agency of ${item.toptier_agency.name} ${topAbbreviation}`,
                data: Object.assign({}, item, {
                    agencyType: 'subtier'
                })
            });
        }
    });

    // For searches for FEMA, leave the results in the same order as the API response
    if (!isFema(searchString)) {
        // Separate top and subtier agencies
        let toptierAgencies = filter(agencies, ['data.agencyType', 'toptier']);
        let subtierAgencies = filter(agencies, ['data.agencyType', 'subtier']);

        // Sort individual groups alphabetically
        toptierAgencies = sortBy(toptierAgencies, 'title');
        subtierAgencies = sortBy(subtierAgencies, 'title');

        agencies = slice(concat(toptierAgencies, subtierAgencies), 0, 10);
    }

    return agencies;
};

const performSecondarySearch = (results, searchString, selectedAgencies) => {
    if (isFema(searchString)) {
        // don't change the order of results returned from the API
        return parseAutocompleteAgencies(slice(results, 0, 10), searchString, selectedAgencies);
    }

    // search within the returned data
    // create a search index with the API response records
    const search = new Search('id');
    search.addIndex(['toptier_agency', 'name']);
    search.addIndex(['subtier_agency', 'name']);
    search.addIndex(['toptier_agency', 'abbreviation']);
    search.addIndex(['subtier_agency', 'abbreviation']);

    // add the API response as the data source to search within
    search.addDocuments(results);

    // use the JS search library to search within the records
    const searchResults = search.search(searchString);

    const toptier = [];
    const subtier = [];

    // re-group the responses by top tier and subtier
    searchResults.forEach((item) => {
        if (item.toptier_flag) {
            toptier.push(item);
        }
        else {
            subtier.push(item);
        }
    });

    // combine the two arrays and limit it to 10
    const improvedResults = slice(concat(toptier, subtier), 0, 10);

    return parseAutocompleteAgencies(improvedResults, searchString, selectedAgencies);
};

const useAgencyAutocomplete = (agencyType, searchText, selectedAgencies) => {
    const fetchAgencies = agencyType === 'Awarding' ? fetchAwardingAgencies : fetchFundingAgencies;
    // only search if search is 3 or more characters
    const enabled = searchText.length >= 3;

    // memoized so react-query doesn't re-run the secondary search on every render
    const select = useCallback(
        (results) => performSecondarySearch(results, searchText, selectedAgencies),
        [searchText, selectedAgencies]
    );

    const { data, isSuccess, isError, isLoading, error } = useQuery({
        queryKey: ['agencyAutocomplete', agencyType, searchText],
        queryFn: ({ signal }) => {
            const request = fetchAgencies({ search_text: searchText, limit: 20 });
            // cancel the in-flight request if the query is cancelled
            signal.addEventListener('abort', () => request.cancel(), { once: true });
            return request.promise.then((res) => res.data.results);
        },
        select,
        enabled,
        // surface failures right away instead of after the default retries
        retry: false
    });

    const agencies = data || [];
    const noResults = enabled && (isError || (isSuccess && agencies.length === 0));

    return { agencies, noResults, isSuccess, isError, isLoading, error };
};

export default useAgencyAutocomplete;
