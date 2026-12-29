/**
 * useRequestGlossaryTerms.jsx
 * Created by JD House on 12/22/2026
 */

import { useQuery } from '@tanstack/react-query';
import { fetchAllTerms } from 'helpers/glossaryHelper';

const emptyArray = [];

// shares the 'allGlossaryTerms' cache entry with containers/glossary/useFetchAllTerms
const useRequestGlossaryTerms = () => {
    const { data, isSuccess, isLoading, error } = useQuery({
        queryKey: ['allGlossaryTerms'],
        queryFn: () => fetchAllTerms().promise,
        select: (res) => res?.data?.results ?? emptyArray,
        staleTime: 60000
    });

    return { data: data ?? emptyArray, isSuccess, isLoading, error };
};

export default useRequestGlossaryTerms;
