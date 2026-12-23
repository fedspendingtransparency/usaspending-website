/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TimePeriodFilter from 'components/bulkDownload/awards/filters/dateRange/TimePeriodFilter';

const setup = (props = {}) => {
    const fns = {
        updateStartDate: jest.fn(),
        updateEndDate: jest.fn(),
        setValidDates: jest.fn()
    };
    const defaults = { filterTimePeriodStart: '', filterTimePeriodEnd: '', ...fns };
    const utils = render(<TimePeriodFilter {...defaults} {...props} />);
    return { ...fns, ...utils, defaults };
};

const openDatePicker = () => fireEvent.click(screen.getByLabelText('date_picker'));
const startInput = () => screen.getByLabelText('startDateBulk-input-field');
const endInput = () => screen.getByLabelText('endDateBulk-input-field');
const type = (input, value) => fireEvent.change(input, { target: { value } });

describe('TimePeriodFilter', () => {
    it('does not call the parent on mount', () => {
        const { updateStartDate, updateEndDate, setValidDates } = setup({
            filterTimePeriodStart: '2024-01-01',
            filterTimePeriodEnd: '2024-03-01'
        });
        expect(updateStartDate).not.toHaveBeenCalled();
        expect(updateEndDate).not.toHaveBeenCalled();
        expect(setValidDates).not.toHaveBeenCalled();
    });

    it('commits a valid range synchronously from the date picker', () => {
        const { updateStartDate, updateEndDate, setValidDates } = setup();
        openDatePicker();
        type(startInput(), '01/01/2024');
        type(endInput(), '03/01/2024');

        expect(updateStartDate).toHaveBeenLastCalledWith('2024-01-01');
        expect(updateEndDate).toHaveBeenLastCalledWith('2024-03-01');
        expect(setValidDates).toHaveBeenLastCalledWith(true);
    });

    it('shows an incomplete error and marks dates invalid with only a start date', () => {
        const { updateStartDate, setValidDates } = setup();
        openDatePicker();
        type(startInput(), '01/01/2024');

        expect(updateStartDate).toHaveBeenLastCalledWith('2024-01-01');
        expect(setValidDates).toHaveBeenLastCalledWith(false);
        expect(screen.getByText('Date range must have a start date and end date.')).toBeTruthy();
    });

    it('shows an order error and does not commit when end is before start', () => {
        const { updateStartDate, updateEndDate, setValidDates } = setup({
            filterTimePeriodStart: '2024-03-01',
            filterTimePeriodEnd: '2024-04-01'
        });
        openDatePicker();
        type(endInput(), '01/01/2024');

        expect(screen.getByText('The end date cannot be earlier than the start date.')).toBeTruthy();
        expect(updateStartDate).not.toHaveBeenCalled();
        expect(updateEndDate).not.toHaveBeenCalled();
        expect(setValidDates).toHaveBeenLastCalledWith(false);
    });

    it('shows a range error when the range exceeds one year', () => {
        const { updateStartDate } = setup({
            filterTimePeriodStart: '2024-03-01',
            filterTimePeriodEnd: '2024-04-01'
        });
        openDatePicker();
        type(startInput(), '01/01/2020');

        expect(screen.getByText('Date range cannot span more than one year.')).toBeTruthy();
        expect(updateStartDate).not.toHaveBeenCalled();
    });

    it('clears the start date when its picker is emptied', () => {
        const { updateStartDate, updateEndDate, setValidDates } = setup({
            filterTimePeriodStart: '2024-03-01',
            filterTimePeriodEnd: '2024-04-01'
        });
        openDatePicker();
        type(startInput(), '');

        expect(updateStartDate).toHaveBeenLastCalledWith('');
        expect(updateEndDate).toHaveBeenLastCalledWith('2024-04-01');
        expect(setValidDates).toHaveBeenLastCalledWith(false);
    });

    it('re-syncs the displayed dates when the persisted props change', () => {
        const { rerender, defaults } = setup({
            filterTimePeriodStart: '2024-03-01',
            filterTimePeriodEnd: '2024-04-01'
        });
        openDatePicker();
        expect(startInput().value).toBe('03/01/2024');

        rerender(<TimePeriodFilter
            {...defaults}
            filterTimePeriodStart="2024-05-01"
            filterTimePeriodEnd="2024-06-01" />);

        expect(startInput().value).toBe('05/01/2024');
        expect(endInput().value).toBe('06/01/2024');
    });
});
