import { useQuery } from '@tanstack/react-query';
import { requestBudgetSubfunctionList } from 'helpers/bulkDownloadHelper';

const emptyArray = [];
const placeholderData = { data: { results: [] } };

const useRequestBudgetSubfunctionList = (budgetFunction) => {
    const { data, isSuccess, isLoading, error } = useQuery({
        queryKey: ['requestBudgetSubfunctionList', budgetFunction],
        queryFn: () => requestBudgetSubfunctionList({ budget_function: budgetFunction }).promise,
        select: (res) => res.data.results ?? emptyArray,
        placeholderData,
        enabled: !!budgetFunction
    });

    return { data: data ?? emptyArray, isSuccess, isLoading, error };
};

export default useRequestBudgetSubfunctionList;
