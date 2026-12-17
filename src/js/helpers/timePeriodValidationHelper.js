/**
 * timePeriodValidationHelper.js
 * Pure validation for the bulk download award date range
 **/

const dayjs = require('dayjs');
const isSameOrAfter = require('dayjs/plugin/isSameOrAfter');

dayjs.extend(isSameOrAfter);

export const errorTypes = {
    order: {
        title: 'Invalid Dates',
        message: 'The end date cannot be earlier than the start date.',
        type: 'end',
        active: true
    },
    range: {
        title: 'Invalid Date Range',
        message: 'Date range cannot span more than one year.',
        type: 'end',
        active: true
    },
    invalid: {
        title: 'Invalid Date',
        message: 'Invalid date',
        active: true
    },
    incomplete: {
        title: 'Incomplete',
        message: 'Date range must have a start date and end date.',
        type: null,
        active: true
    },
    empty: {
        title: '',
        message: '',
        type: null,
        active: false
    }
};

const DATE_FORMAT = 'YYYY-MM-DD';

/**
 * @param startVal a date string, Dayjs object or ''
 * @param endVal a date string, Dayjs object or ''
 * @returns {{ error: object, commit: { start: string, end: string, valid: boolean } | null }}
 * `commit` is the value to push to the parent/redux, or null if nothing should be pushed
 */
export const validateDateRange = (startVal, endVal) => {
    const start = dayjs(startVal || null);
    const end = dayjs(endVal || null);
    const startValid = start.isValid();
    const endValid = end.isValid();

    if (startValid && endValid) {
        if (!end.isSameOrAfter(start)) {
            return { error: errorTypes.order, commit: null };
        }
        if (!start.isSameOrAfter(end.subtract(1, 'y'))) {
            return { error: errorTypes.range, commit: null };
        }
        return {
            error: errorTypes.empty,
            commit: { start: start.format(DATE_FORMAT), end: end.format(DATE_FORMAT), valid: true }
        };
    }

    if (startValid || endValid) {
        // open-ended date range
        return {
            error: { ...errorTypes.incomplete, type: startValid ? 'end' : 'start' },
            commit: {
                start: startValid ? start.format(DATE_FORMAT) : '',
                end: endValid ? end.format(DATE_FORMAT) : '',
                valid: false
            }
        };
    }

    // user has cleared the dates, which means we should clear the date range filter
    return { error: errorTypes.empty, commit: { start: '', end: '', valid: false } };
};
