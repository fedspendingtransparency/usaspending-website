import { useQuery } from '@tanstack/react-query';
import { requestBudgetSubfunctionList } from 'helpers/bulkDownloadHelper';

const useRequestAgenciesList = (budgetFunction) => {
    const { data, isSuccess, isLoading, error } = useQuery({
        queryKey: ['requestBudgetSubfunctionList', budgetFunction],
        queryFn: () => requestBudgetSubfunctionList(budgetFunction).promise,
        placeholderData: { data: { results: [] } },
        enabled: !!budgetFunction
    });

    console.log(budgetFunction);

    return { data: data.data.results, isSuccess, isLoading, error };
};

export default useRequestAgenciesList;
