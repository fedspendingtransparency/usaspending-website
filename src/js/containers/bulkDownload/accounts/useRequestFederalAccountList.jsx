import { useQuery } from '@tanstack/react-query';
import { requestFederalAccountList } from 'helpers/bulkDownloadHelper';

const placeholderData = [];

const fetchAllPages = async (agencyCode, signal) => {
    const results = [];
    let page = 1;
    let hasNext = true;

    while (hasNext) {
        // don't start another page once the query has been cancelled
        signal?.throwIfAborted();

        const req = requestFederalAccountList(agencyCode, page);

        // bridge Query's AbortSignal to the helper's cancel-token style
        signal?.addEventListener('abort', req.cancel, { once: true });

        let data;
        try {
            ({ data } = await req.promise);
        }
        finally {
            // the page is settled, so its cancel handler is no longer needed
            signal?.removeEventListener('abort', req.cancel);
        }

        results.push(...data.results);
        hasNext = data.hasNext;
        page += 1;
    }
    return results;
};

const useRequestFederalAccountList = (code) => {
    const { data, isSuccess, isLoading, error, isPlaceholderData } = useQuery({
        queryKey: ['requestFederalAccountList', code],
        queryFn: ({ signal }) => fetchAllPages(code, signal),
        select: (res) => res ?? placeholderData,
        placeholderData,
        enabled: !!code
    });

    // a cleared agency (disabled query) yields an empty list, as the original did
    return { data: data ?? placeholderData, isSuccess, isLoading, error, isPlaceholderData };
};

export default useRequestFederalAccountList;
