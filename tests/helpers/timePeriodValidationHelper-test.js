/**
 * @jest-environment jsdom
 */
import { errorTypes, validateDateRange } from 'helpers/timePeriodValidationHelper';

const dayjs = require('dayjs');

describe('validateDateRange', () => {
    it('commits a valid range', () => {
        const { error, commit } = validateDateRange('2024-01-01', '2024-06-30');
        expect(error).toEqual(errorTypes.empty);
        expect(commit).toEqual({ start: '2024-01-01', end: '2024-06-30', valid: true });
    });

    it('accepts Dayjs objects', () => {
        const { commit } = validateDateRange(dayjs('2024-01-01'), dayjs('2024-01-31'));
        expect(commit).toEqual({ start: '2024-01-01', end: '2024-01-31', valid: true });
    });

    it('accepts a range of exactly one year', () => {
        expect(validateDateRange('2023-06-30', '2024-06-30').commit.valid).toBe(true);
    });

    it('returns an order error without committing when end is before start', () => {
        const { error, commit } = validateDateRange('2024-06-30', '2024-01-01');
        expect(error).toEqual(errorTypes.order);
        expect(commit).toBeNull();
    });

    it('returns a range error without committing when range exceeds one year', () => {
        const { error, commit } = validateDateRange('2022-01-01', '2024-01-01');
        expect(error).toEqual(errorTypes.range);
        expect(commit).toBeNull();
    });

    it('treats a missing end as incomplete', () => {
        const { error, commit } = validateDateRange('2024-01-01', '');
        expect(error).toEqual({ ...errorTypes.incomplete, type: 'end' });
        expect(commit).toEqual({ start: '2024-01-01', end: '', valid: false });
    });

    it('treats a missing start as incomplete', () => {
        const { error, commit } = validateDateRange('', '2024-01-01');
        expect(error).toEqual({ ...errorTypes.incomplete, type: 'start' });
        expect(commit).toEqual({ start: '', end: '2024-01-01', valid: false });
    });

    it('clears everything when both are empty, undefined or null', () => {
        [['', ''], [undefined, undefined], [null, null]].forEach(([s, e]) => {
            const { error, commit } = validateDateRange(s, e);
            expect(error).toEqual(errorTypes.empty);
            expect(commit).toEqual({ start: '', end: '', valid: false });
        });
    });
});
