/**
 * useFetchBreakdown.jsx
 * Created by Josue Aguilar on 05/07/2026
 */

import { useState } from "react";
import { fetchBreakdown } from "helpers/explorerHelper";
import { useQuery } from "@tanstack/react-query";

// stable reference so consumers can compare data by identity while loading
const EMPTY_DATA = { results: [] };

const selectRandomIndex = () => Math.floor(Math.random() * 10);

const useFetchBreakdown = (params) => {
    // picked once per mount
    const [randomIndex] = useState(selectRandomIndex);

    const fy = params.filters?.fy;
    const period = params.filters?.period;

    const { data: res, isLoading, error } = useQuery({
        queryKey: ['fetchBreakdown', fy, period, params],
        queryFn: () => fetchBreakdown(params).promise,
        enabled: !!fy && !!period,
        staleTime: 60000
    });

    const data = res?.data || EMPTY_DATA;
    const total = data?.total || [];

    return {
        data, total, randomIndex, error, loading: isLoading
    };
};

export default useFetchBreakdown;
