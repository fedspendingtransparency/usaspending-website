import { useQuery } from '@tanstack/react-query';
import { requestFederalAccountList } from 'helpers/bulkDownloadHelper';

const emptyList = [];

const fetchAllPages = async (agencyCode, signal) => {
    const results = [];
    let page = 1;
    let hasNext = true;

    while (hasNext) {
        const req = requestFederalAccountList(agencyCode, page);

        // bridge Query's AbortSignal to the helper's cancel-token style
        signal?.addEventListener('abort', req.cancel, { once: true });

        const { data } = await req.promise;

        results.push(...data.results);
        hasNext = data.hasNext;
        page += 1;
    }
    return results;
};

const useRequestFederalAccountList = (code) => {
    const { data, isSuccess, isLoading, error } = useQuery({
        queryKey: ['requestFederalAccountList', code],
        queryFn: ({ signal }) => fetchAllPages(code, signal),
        enabled: !!code
    });

    // a cleared agency (disabled query) yields an empty list, as the original did
    return { data: code && data ? data : emptyList, isSuccess, isLoading, error };
};

export default useRequestFederalAccountList;
