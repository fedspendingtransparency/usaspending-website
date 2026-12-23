/**
 * TimePeriodFilter.jsx
 * Created by Lizzie Salita 11/1/17
 **/

import React, { useState } from 'react';
import PropTypes from 'prop-types';
import ComboBox from 'components/sharedComponents/ComboBox';
import FilterSectionTitle from 'components/bulkDownload/FilterSelectionTitle';
import dayjs from 'dayjs';

import {
    allFiscalYears,
    convertFYToDateRange
} from 'helpers/fiscalYearHelper';
import { errorTypes, validateDateRange } from 'helpers/timePeriodValidationHelper';
import { awardDownloadOptions } from 'dataMapping/bulkDownload/bulkDownloadOptions';
import BulkDownloadRadioButton from 'components/sharedComponents/BulkDownloadRadioButton';

import DownloadDateRange from './DownloadDateRange';

const propTypes = {
    filterTimePeriodStart: PropTypes.string,
    filterTimePeriodEnd: PropTypes.string,
    updateStartDate: PropTypes.func,
    updateEndDate: PropTypes.func,
    setValidDates: PropTypes.func
};

const TimePeriodFilter = ({
    filterTimePeriodStart,
    filterTimePeriodEnd,
    updateStartDate,
    updateEndDate,
    setValidDates
}) => {
    // The values being edited can differ from the persisted ones (e.g. an end date before the
    // start date is shown with an error but never committed), so they live in local state next to
    // the persisted values they were last synced from.
    const [draft, setDraft] = useState({
        start: filterTimePeriodStart,
        end: filterTimePeriodEnd,
        syncedStart: filterTimePeriodStart,
        syncedEnd: filterTimePeriodEnd
    });
    // only holds errors from unparseable typed input, range errors are derived below
    const [inputError, setInputError] = useState(null);
    const [currentTimeType, setCurrentTimeType] = useState('time_period');
    let defaultValue = '';

    // Discard the draft when the persisted (redux) dates change, e.g. the filters were reset.
    // A `key` reset isn't an option: every valid edit is persisted, so it would remount the
    // pickers (losing focus and the chosen time period type) on each keystroke.
    // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
    let { start: startDateBulkUI, end: endDateBulkUI } = draft;
    if (draft.syncedStart !== filterTimePeriodStart || draft.syncedEnd !== filterTimePeriodEnd) {
        startDateBulkUI = filterTimePeriodStart;
        endDateBulkUI = filterTimePeriodEnd;
        setDraft({
            start: startDateBulkUI,
            end: endDateBulkUI,
            syncedStart: filterTimePeriodStart,
            syncedEnd: filterTimePeriodEnd
        });
    }

    const { error: rangeError } = validateDateRange(startDateBulkUI, endDateBulkUI);
    const error = inputError || rangeError;

    // set the UI values and push the result of validation to the parent
    const applyDates = (start, end) => {
        const { commit } = validateDateRange(start, end);
        setDraft((prev) => ({ ...prev, start, end }));
        setInputError(null);
        if (commit) {
            updateStartDate(commit.start);
            updateEndDate(commit.end);
            setValidDates(commit.valid);
        }
        else {
            setValidDates(false);
        }
    };

    const handleDateUpdate = (start = '', end = '') => {
        applyDates(start, end);
    };

    const handleComboDateChange = (e) => {
        e.preventDefault();
        const value = e.target.value;
        if (value) {
            const [start, end] = value.split(' - ')
                .map((date) => dayjs(date.trim()));

            handleDateUpdate(start, end);
        }
    };

    const handleDateChange = (date, dateType) => {
        const isStart = dateType === 'startDateBulk';
        const value = date ? dayjs(date) : null;

        if (value?.isValid() || date === '') {
            // a valid date, or the user wants to clear the picker
            const next = value?.isValid() ? value : '';
            applyDates(
                isStart ? next : startDateBulkUI,
                isStart ? endDateBulkUI : next
            );
        }
        else {
            setInputError({ ...errorTypes.invalid, type: isStart ? 'start' : 'end' });
            setValidDates(false);
        }
    };

    // comboBox options data manipulation
    const periodOptions = awardDownloadOptions.dateRangeButtons.map((range) => (
        {
            text: range.label,
            value: `${range.startDate} - ${range.endDate}`
        }
    ));

    for (const year of allFiscalYears(2001)) {
        const fyDateRange = convertFYToDateRange(year);
        periodOptions.push({
            text: `FY ${year}`,
            value: `${fyDateRange[0]} - ${fyDateRange[1]}`
        });
    }

    if (startDateBulkUI && endDateBulkUI) {
        const start = dayjs.isDayjs(startDateBulkUI) ?
            startDateBulkUI.format('YYYY-MM-DD') :
            startDateBulkUI;
        const end = dayjs.isDayjs(endDateBulkUI) ?
            endDateBulkUI.format('YYYY-MM-DD') :
            endDateBulkUI;

        const searchValue = `${start} - ${end}`;
        const persistedOption = periodOptions.find((option) => option.value === searchValue);

        if (persistedOption) {
            defaultValue = persistedOption.text;
        }
    }

    const timePeriodTypeList = awardDownloadOptions
        .timePeriodTypes
        .map(({ name, label, description }) => (
            <BulkDownloadRadioButton
                name="periodType"
                value={name}
                checked={currentTimeType === name}
                onChange={() => setCurrentTimeType(name)}
                label={label}
                description={description}
                key={name} />
        ));

    return (

        <div className="download-filter">
            <FilterSectionTitle type="dateRange" />
            <div className="download-filter__content time-period">
                <div className="input-container">
                    {timePeriodTypeList}
                </div>
                {currentTimeType === 'time_period' ?
                    (
                        <div className="combo-box-container">
                            <ComboBox
                                optionsArray={periodOptions}
                                onSelect={handleComboDateChange}
                                onClearSelect={handleDateUpdate}
                                formName="time-period-combo"
                                label={<>Time Period <span className="required">(Required)</span></>}
                                placeholder="Select time period"
                                defaultValue={defaultValue} />
                        </div>
                    ) :
                    (
                        <DownloadDateRange
                            datePlaceholder=""
                            startDate={startDateBulkUI}
                            endDate={endDateBulkUI}
                            onDateChange={handleDateChange}
                            error={error} />
                    )}

                <p className="download-filter__content-note">
                    <span className="download-filter__content-note_bold">Note: </span>
                    Data is available for download from 10/01/2000 (FY 2001) - present.
                </p>
            </div>
        </div>
    );
};

TimePeriodFilter.propTypes = propTypes;
export default TimePeriodFilter;
