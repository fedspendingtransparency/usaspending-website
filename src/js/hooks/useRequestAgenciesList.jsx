import { useQuery } from '@tanstack/react-query';
import { requestAgenciesList } from '../helpers/bulkDownloadHelper';

// TODO: replace the requestAgenciesList calls in
//      * AwardDataContainer.jsx

const placeholder = { cfoAgencies: [], otherAgencies: [] };
const placeholderData = { data: { agencies: placeholder } };
const select = (res) => ({
    cfoAgencies: res.data.agencies?.cfo_agencies ?? [],
    otherAgencies: res.data.agencies?.other_agencies ?? []
});

const useRequestAgenciesList = (type, agency = 0) => {
    const { data, isSuccess, isLoading, error, isPlaceholderData } = useQuery({
        queryKey: ['requestAgenciesList', type, agency],
        queryFn: () => requestAgenciesList({ type, agency }).promise,
        select,
        placeholderData
    });

    return { data: data ?? placeholder, isSuccess, isLoading, error, isPlaceholderData };
};

export default useRequestAgenciesList;
