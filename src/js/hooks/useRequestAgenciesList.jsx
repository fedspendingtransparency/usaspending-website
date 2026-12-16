import { useQuery } from '@tanstack/react-query';
import { requestAgenciesList } from '../helpers/bulkDownloadHelper';

// TODO: replace the requestAgenciesList calls in
//      * AwardDataContainer.jsx

const useRequestAgenciesList = (type, agency = 0) => {
    const { data, isSuccess, isLoading, error } = useQuery({
        queryKey: ['requestAgenciesList', type, agency],
        queryFn: () => requestAgenciesList({ type, agency }).promise,
        placeholderData: { data: { agencies: { cfo_agencies: [], other_agencies: [] } } }
    });

    return { data: data.data, isSuccess, isLoading, error };
};

export default useRequestAgenciesList;
