import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { fetchTasCategoryTotals } from '../../../apis/account';
import AccountSearchOperation from '../../../models/v1/account/queries/AccountSearchOperation';
import { categoryLabelFields } from '../../../dataMapping/accounts/accountFields';
import { formatMoney } from '../../../helpers/moneyFormatter';

const useAccountSearchOperation = (group, id, page, categoryScope) => {
    const reduxFilters = useSelector((state) => state.account.filters);
    // program activity ids are translated using an exchange that the filter container fills in
    // right before it stores the available options, so re-translate when they change
    const programActivityOptions = useSelector((state) => state.account.filterOptions.programActivity);

    const { filterParams, incompleteDateRange } = useMemo(() => {
        const filters = new AccountSearchOperation(id);
        filters.fromState(reduxFilters);
        return {
            // plain, serializable params keep the query key stable and reflect every applied filter
            filterParams: filters.toParams(),
            // a custom date range with a missing start or end date produces no time filter, which would
            // silently return all-time totals, so wait until the range is complete
            incompleteDateRange: filters.dateType === 'dr' && filters.dateRange.length !== 2
        };
        // programActivityOptions is not read directly, but fromState translates ids through its exchange
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reduxFilters, id, programActivityOptions]);

    const { data, isError, isLoading } = useQuery({
        enabled: !incompleteDateRange,
        queryKey: ['fetchTasCategoryTotals', group, filterParams, page, categoryScope],
        queryFn: () => fetchTasCategoryTotals({
            group,
            field: 'obligations_incurred_by_program_object_class_cpe',
            aggregate: 'sum',
            order: ['-aggregate'],
            filters: filterParams,
            page,
            limit: 5,
            auditTrail: `Rank vis - ${categoryScope}`
        }).promise
    });

    const parsedData = useMemo(() => {
        const results = data?.data.results;

        const labelSeries = [];
        const dataSeries = [];
        const descriptions = [];

        if (!results) return {
            labelSeries,
            dataSeries,
            descriptions,
            hasNextPage: false,
            hasPreviousPage: false
        };

        const labelField = categoryLabelFields[categoryScope];

        // iterate through each response object and break it up into groups, x series, and y series
        data.data.results.forEach((item) => {
            const adjustedValue = parseFloat(item.aggregate);

            labelSeries.push(item[labelField]);
            dataSeries.push(parseFloat(adjustedValue));

            const description = `Obligated balance for ${item[labelField]}: \
${formatMoney(adjustedValue)}`;
            descriptions.push(description);
        });

        return {
            labelSeries,
            dataSeries,
            descriptions,
            hasNextPage: data.data.page_metadata.has_next_page,
            hasPreviousPage: data.data.page_metadata.has_previous_page
        };
    }, [data, categoryScope]);

    return {
        data: parsedData,
        error: isError,
        loading: isLoading,
        incompleteDateRange
    };
};

export default useAccountSearchOperation;
