import { useQuery } from '@tanstack/react-query';
import { requestBudgetFunctionList } from 'helpers/bulkDownloadHelper';

const emptyArray = [];
const placeholderData = { data: { results: [] } };

const useRequestBudgetFunctionList = () => {
    const { data, isSuccess, isLoading, error, isPlaceholderData } = useQuery({
        queryKey: ['requestBudgetFunctionList'],
        queryFn: () => requestBudgetFunctionList().promise,
        select: (res) => res.data.results ?? emptyArray,
        placeholderData
    });

    return { data: data ?? emptyArray, isSuccess, isLoading, error, isPlaceholderData };
};

export default useRequestBudgetFunctionList;
