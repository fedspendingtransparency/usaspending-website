/**
 * useSmartAssistAccess.js
 *
 * Whether this visitor may use Smart Assist: true on QAT, or when the key from their link (see smartAssistKey.js)
 * is accepted by the API. Until the check finishes, and whenever it fails, the answer is false.
 * Created by Nick Torres 12/22/2026
 */

import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { QAT } from 'GlobalConstants';
import { setSmartAssistIsVisible } from 'redux/actions/search/searchViewActions';
import { checkSmartAssistKey, clearSmartAssistKey, getSmartAssistKey } from 'helpers/smartAssistKey';

export const SMART_ASSIST_ACCESS_QUERY_KEY = ['smart-assist-access'];

// the API rejected the key on a later request: forget it, and let every consumer of the check see "no access"
export const revokeSmartAssistAccess = (queryClient) => {
    clearSmartAssistKey();
    queryClient.setQueryData(SMART_ASSIST_ACCESS_QUERY_KEY, false);
};

const useSmartAssistAccess = () => {
    const dispatch = useDispatch();
    const hasKey = Boolean(getSmartAssistKey());

    const { data, isLoading } = useQuery({
        queryKey: SMART_ASSIST_ACCESS_QUERY_KEY,
        enabled: hasKey,
        retry: false,
        // a failed check (outage) is not retried on every mount; Smart Assist stays hidden until the page is reloaded
        retryOnMount: false,
        staleTime: Infinity,
        queryFn: async () => {
            const key = getSmartAssistKey();
            if (!key) return false;
            const isValid = await checkSmartAssistKey(key);
            if (!isValid) clearSmartAssistKey();
            return isValid;
        }
    });

    // QAT shows Smart Assist without a key, until the API rejects the key (or the lack of one) with a 401
    const hasAccess = data === true || (Boolean(QAT) && data !== false);

    // other parts of the app (sidebar, mobile filters, search landing) read the flag from redux
    useEffect(() => {
        if (hasAccess) {
            dispatch(setSmartAssistIsVisible(true));
        }
        else if (data === false) {
            dispatch(setSmartAssistIsVisible(false));
        }
    }, [hasAccess, data, dispatch]);

    return { hasAccess, isChecking: isLoading };
};

export default useSmartAssistAccess;
