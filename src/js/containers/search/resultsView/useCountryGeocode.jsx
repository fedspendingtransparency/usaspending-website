/**
 * useCountryGeocode.jsx
 */

import { useQuery } from '@tanstack/react-query';
import { performCountryGeocode } from 'helpers/mapHelper';

/**
 * @param {string|null} countryCode - country to geocode; the query is off when this is empty
 * @returns {{ center: number[]|null|undefined }} - undefined while loading or on error,
 *   null if Mapbox finds nothing, otherwise [lng, lat]
 */
const useCountryGeocode = (countryCode) => {
    const { data } = useQuery({
        queryKey: ['countryGeocode', countryCode],
        queryFn: ({ signal }) => {
            const request = performCountryGeocode(countryCode);
            // cancel the in-flight axios request when a newer query supersedes this one
            signal?.addEventListener('abort', () => request.cancel());
            return request.promise;
        },
        enabled: !!countryCode,
        // a country's center doesn't change, so cache it for the session
        staleTime: Infinity,
        retry: false,
        select: (res) => res.data?.features?.[0]?.center ?? null
    });

    return { center: data };
};

export default useCountryGeocode;
