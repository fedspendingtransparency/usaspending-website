/**
 * useFetchDataFromHash.jsx
 * Created by Andrea Blackwell 09/23/26
 */

import { useQuery } from '@tanstack/react-query';

import { restoreUrlHash, parseRemoteFilters } from 'helpers/searchHelper';

const parseFilters = (d) => {
    const filtersInImmutableStructure = parseRemoteFilters(d.data.filter);
    return {
        filters: filtersInImmutableStructure && Object.keys(filtersInImmutableStructure).length > 0 ?
            filtersInImmutableStructure :
            {},
        smartAssistSearchId: d.data.filter?.smartAssistSearchId
    };
};

export const useFetchDataFromHash = (nlHash) => {
    const hash = nlHash;

    const { data, error, isLoading, refetch, isSuccess } = useQuery({
        queryKey: [`hash-${hash}`],
        queryFn: () => restoreUrlHash({ hash: hash }).promise,
        enabled: false,
        retry: false,
        select: parseFilters
    });

    return { filterResults: data, hashError: error, isLoadingFilters: isLoading, loadResultsView: refetch, hashSuccess: isSuccess };
};

export default useFetchDataFromHash;
