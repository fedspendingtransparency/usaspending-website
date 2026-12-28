import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { get } from 'lodash-es';
import { useQuery } from '@tanstack/react-query';

import { setSubmissionPeriods } from 'redux/actions/account/accountActions';
import { getLatestPeriod, getLatestPeriodAsDayjs } from 'helpers/accountHelper';
import { fetchAllSubmissionDates } from 'apis/account';
import {
    getLastPeriodWithinQuarterByPeriod,
    getPeriodWithTitleById,
    isPeriodSelectable,
    isPeriodVisible
} from 'helpers/aboutTheDataHelper';
import { combineQueryParams, getQueryParamString } from 'helpers/queryParams';
import useQueryParams from 'hooks/useQueryParams';

// TODO: Refactor existing consumers of WithLatestFy to use this custom hook
export const useLatestAccountData = () => {
    const dispatch = useDispatch();
    const { submissionPeriods } = useSelector((state) => state.account);

    const hasPeriods = submissionPeriods.size > 0;

    const { isError, error } = useQuery({
        queryKey: ['fetchAllSubmissionDates'],
        // the store is the single source of truth: populate it once per fetch (requests are
        // shared between consumers), and cancel the request if every consumer unmounts
        queryFn: async ({ signal }) => {
            const request = fetchAllSubmissionDates();
            signal?.addEventListener('abort', () => request.cancel());
            const response = await request.promise;
            dispatch(setSubmissionPeriods(response.data.available_periods));
            return response;
        },
        enabled: !hasPeriods
    });

    const errorMsg = isError && !hasPeriods ?
        get(error, 'message', 'Error fetching active periods. Please refresh your browser.') :
        '';

    // derived from the store so consumers never see "loaded but empty"
    const isLoading = !hasPeriods && !isError;

    const { latestMoment, latestPeriod } = useMemo(() => {
        const periods = submissionPeriods.toJS();
        return {
            latestMoment: periods.length ? getLatestPeriodAsDayjs(periods) : null,
            latestPeriod: getLatestPeriod(periods)
        };
    }, [submissionPeriods]);

    return [
        latestMoment,
        submissionPeriods,
        latestPeriod,
        isLoading,
        errorMsg
    ];
};

const isValidateParam = (param) => {
    const value = parseInt(param, 10);
    return !isNaN(value) && isFinite(value) && param.trim() !== '';
};

/*
    * useValidTimeBasedQueryParams
    * this function enforces validation logic for
    * fiscal years and fiscal periods in the URL as query params
    * by using the latest submission periods as a reference.
*/
export const useValidTimeBasedQueryParams = (
    currentUrlFy, currentUrlPeriod = null, requiredParams = ['fy', 'period']
) => {
    const history = useNavigate();
    const params = useQueryParams();
    const existingParams = { ...params };

    if (!isValidateParam(existingParams.fy)) {
        delete existingParams.fy;
    }

    if (!isValidateParam(existingParams.period)) {
        delete existingParams.period;
    }

    const [, submissionPeriods, latestSubmission] = useLatestAccountData();
    const { year: latestFy, period: latestPeriod } = latestSubmission;
    const [{ period, fy }, setYearAndPeriod] = useState({ period: '', fy: '' });

    const updateUrl = (newParamsAsObj) => {
        const newQueryParams = combineQueryParams(existingParams, newParamsAsObj);
        setYearAndPeriod(newParamsAsObj);
        history(`${getQueryParamString(newQueryParams)}`, { replace: true });
    };

    const handleTimeChange = useCallback((y, p = null) => {
        if (y && p) {
            updateUrl({ fy: `${y}`, period: `${p}` });
        }
        else if (y) {
            updateUrl({ fy: `${y}` });
        }
        else if (p) {
            updateUrl({ period: `${p}` });
        }
    });

    useEffect(() => {
    // Handles defining undefined params
        const isDataReadyForLatest = (submissionPeriods.size && latestFy && latestPeriod);
        const periodAndFyRequired = (
            requiredParams.includes('fy') &&
            requiredParams.includes('period')
        );

        if (isDataReadyForLatest && requiredParams.some((p) => !existingParams[p])) {
            if (periodAndFyRequired && !existingParams.fy && existingParams.period) {
                handleTimeChange(latestFy);
            }
            // only need to update the fy
            else if (periodAndFyRequired && existingParams.fy && !existingParams.period) {
                handleTimeChange(null, latestPeriod);
            }
            // only need to update the period
            else if (periodAndFyRequired && !existingParams.fy && !existingParams.period) {
                handleTimeChange(latestFy, latestPeriod);
            }
            else if (isDataReadyForLatest && requiredParams.includes('fy') && !existingParams.fy) {
                handleTimeChange(latestFy);
            }
            else if (
                isDataReadyForLatest &&
                requiredParams.includes('period') &&
                existingParams.period
            ) {
                handleTimeChange(null, latestPeriod);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [history, latestFy, latestPeriod, submissionPeriods.size, currentUrlFy, currentUrlPeriod]);

    useEffect(() => {
    // Handles validating defined params
        if (
            submissionPeriods.size &&
            latestFy &&
            latestPeriod &&
            requiredParams.every((p) => existingParams[p])
        ) {
            const availablePeriodsInFy = submissionPeriods.toJS().filter(
                ({ submission_fiscal_year: y }) => parseInt(currentUrlFy, 10) === y
            );

            if (availablePeriodsInFy.length && currentUrlPeriod) {
                // fy selection is valid but what about the period? 🤔
                const validPeriod = isPeriodVisible(availablePeriodsInFy, currentUrlPeriod) ?
                    currentUrlPeriod :
                    `${latestPeriod}`;
                const selectablePeriod = isPeriodSelectable(availablePeriodsInFy, validPeriod) ?
                    validPeriod :
                    getLastPeriodWithinQuarterByPeriod(validPeriod);
                handleTimeChange(currentUrlFy, selectablePeriod);
            }
            else if (currentUrlPeriod) {
                // invalid time selection, use the latest available fy/period 👌
                handleTimeChange(latestFy, latestPeriod);
            }
            else if (availablePeriodsInFy.length) {
                handleTimeChange(currentUrlFy);
            }
            else {
                handleTimeChange(latestFy);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [submissionPeriods, currentUrlFy, currentUrlPeriod, latestPeriod, latestFy]);

    if (requiredParams.length === 1 && requiredParams[0] === 'fy') return [fy, updateUrl];

    return [
        fy,
        period && latestPeriod ? getPeriodWithTitleById(period, latestPeriod) : period,
        updateUrl
    ];
};

// eslint-disable-next-line react/display-name
const withLatestFy = (WrappedComponent, format = null) => (props) => {
    const [
        latestPeriodAsMoment,
        submissionPeriods,
        latestPeriod,
        isLoading,
        errorMsg
    ] = useLatestAccountData();
    return (
        <WrappedComponent
            {...props}
            isFetchLatestFyLoading={isLoading}
            fetchLatestFyError={errorMsg}
            latestSubmissionDate={(latestPeriodAsMoment && format) ?
                latestPeriodAsMoment.format(format) :
                latestPeriodAsMoment}
            submissionPeriods={submissionPeriods.toJS()}
            latestPeriod={latestPeriod} />
    );
};

export default withLatestFy;
