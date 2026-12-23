import {
    clearAccountFilter,
    initialDefaulted,
    selectAccountFilter
} from 'redux/reducers/bulkDownload/accountFilterRules';
import { initialState } from 'redux/reducers/bulkDownload/bulkDownloadReducer';

const start = initialState.accounts;
const transportation = { code: '400', title: 'Transportation' };
const agency = { id: '1', name: 'Department of Agency' };

describe('accountFilterRules', () => {
    it('starts with nothing defaulted', () => {
        expect(start.defaulted).toEqual(initialDefaulted);
    });

    describe('selectAccountFilter', () => {
        it('defaults the agency to All when a budget function is picked first', () => {
            const next = selectAccountFilter(start, 'budgetFunction', transportation);

            expect(next.budgetFunction).toEqual(transportation);
            expect(next.agency).toEqual({ id: 'all', name: 'All' });
            expect(next.defaulted).toEqual({ budgetFunction: false, agency: true });
            expect(next.budgetSubfunction).toEqual({ code: 'all', title: 'All' });
        });

        it('defaults the budget function to All when an agency is picked first', () => {
            const next = selectAccountFilter(start, 'agency', agency);

            expect(next.agency).toEqual(agency);
            expect(next.budgetFunction).toEqual({ code: 'all', title: 'All' });
            expect(next.defaulted).toEqual({ budgetFunction: true, agency: false });
            expect(next.federalAccount).toEqual({ id: 'all', name: 'All' });
        });

        it('keeps the values free of bookkeeping flags', () => {
            const next = selectAccountFilter(start, 'budgetFunction', transportation);

            expect(next.agency).not.toHaveProperty('isDefault');
        });

        it('marks a defaulted filter as user-chosen once the user picks it', () => {
            const defaulted = selectAccountFilter(start, 'budgetFunction', transportation);
            const next = selectAccountFilter(defaulted, 'agency', agency);

            expect(next.defaulted.agency).toBe(false);
        });

        it('empties dependents when "All" is picked', () => {
            const next = selectAccountFilter(start, 'budgetFunction', { code: 'all', title: 'All' });

            expect(next.budgetSubfunction.code).toBe('');
        });

        it('does not touch the original state', () => {
            selectAccountFilter(start, 'budgetFunction', transportation);

            expect(start.agency.id).toBe('');
            expect(start.defaulted).toEqual(initialDefaulted);
        });
    });

    describe('clearAccountFilter', () => {
        it('also clears an agency that was defaulted by the budget function', () => {
            const picked = selectAccountFilter(start, 'budgetFunction', transportation);
            const next = clearAccountFilter(picked, 'budgetFunction');

            expect(next.budgetFunction.code).toBe('');
            expect(next.budgetSubfunction.code).toBe('');
            expect(next.agency.id).toBe('');
            expect(next.defaulted).toEqual(initialDefaulted);
        });

        it('keeps an agency the user chose when the budget function is cleared', () => {
            const picked = selectAccountFilter(
                selectAccountFilter(start, 'budgetFunction', transportation), 'agency', agency
            );
            const next = clearAccountFilter(picked, 'budgetFunction');

            expect(next.agency).toEqual(agency);
        });

        it('also clears a budget function that was defaulted by the agency', () => {
            const picked = selectAccountFilter(start, 'agency', agency);
            const next = clearAccountFilter(picked, 'agency');

            expect(next.agency.id).toBe('');
            expect(next.federalAccount.id).toBe('');
            expect(next.budgetFunction.code).toBe('');
            expect(next.defaulted).toEqual(initialDefaulted);
        });

        it('keeps a budget function the user chose when the agency is cleared', () => {
            const picked = selectAccountFilter(start, 'budgetFunction', transportation);
            const next = clearAccountFilter(picked, 'agency');

            expect(next.budgetFunction).toEqual(transportation);
        });

        it('keeps a user-chosen "All" budget function when the agency is cleared', () => {
            const picked = selectAccountFilter(
                selectAccountFilter(start, 'budgetFunction', { code: 'all', title: 'All' }),
                'agency',
                agency
            );
            const next = clearAccountFilter(picked, 'agency');

            expect(next.budgetFunction.code).toBe('all');
        });
    });
});
