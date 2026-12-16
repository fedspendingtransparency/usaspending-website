import { useQuery } from '@tanstack/react-query';
import { requestBudgetFunctionList } from 'helpers/bulkDownloadHelper';

const useRequestBudgetFunctionList = () => {
    const { data, isSuccess, isLoading, error } = useQuery({
        queryKey: ['requestBudgetFunctionList'],
        queryFn: () => requestBudgetFunctionList().promise,
        placeholderData: { data: { results: [] } }
    });

    return { data: data.data.results, isSuccess, isLoading, error };
};

export default useRequestBudgetFunctionList;
