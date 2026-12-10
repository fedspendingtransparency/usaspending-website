/**
 * @jest-environment jsdom
 */
import React, { useCallback, useState } from 'react';
import userEvent from '@testing-library/user-event';
import { render, screen } from 'test-utils';
import BudgetAgencyGroup from 'components/bulkDownload/accounts/filters/BudgetAgencyGroup';

jest.mock('components/bulkDownload/FilterSelectionTitle', () => jest.fn(() => <div />));

const initialAccounts = {
    budgetFunction: { code: '', title: 'Select a Budget Function' },
    budgetSubfunction: { code: '', title: 'Select a Budget Sub-Function' },
    agency: { id: '', name: 'Select an Agency' },
    federalAccount: { id: '', name: 'Select a Federal Account' }
};

const budgetFunctions = [
    { budget_function_title: 'Transportation', budget_function_code: '400' }
];

const agencies = {
    cfoAgencies: [{ name: 'Department of Agency', toptier_agency_id: 1, toptier_code: '001' }],
    otherAgencies: []
};

const setBudgetSubfunctionList = jest.fn();
const setFederalAccountList = jest.fn();

// Mimics the Redux-backed parent: updateFilter replaces one filter in shared state,
// applied sequentially so several calls in one handler all land.
const Harness = () => {
    const [accounts, setAccounts] = useState(initialAccounts);
    const updateFilter = useCallback(
        (name, value) => setAccounts((prev) => ({ ...prev, [name]: value })),
        []
    );

    return (
        <BudgetAgencyGroup
            budgetFunctions={budgetFunctions}
            budgetSubfunctions={[]}
            agencies={agencies}
            federalAccounts={[]}
            setBudgetSubfunctionList={setBudgetSubfunctionList}
            setFederalAccountList={setFederalAccountList}
            updateFilter={updateFilter}
            accounts={accounts} />
    );
};

const FORM = {
    budgetFunction: 'download-filter__budget-function',
    agency: 'download-filter__agency'
};

const budgetInput = () => screen.getByLabelText('Budget Function');
const agencyInput = () => screen.getByLabelText('Agency');

const choose = async (user, formName, optionText) => {
    await user.click(screen.getByRole('button', { name: `${formName}-on-toggle` }));
    await user.click(screen.getByText(optionText, { selector: 'button' }));
};

const clear = (user, formName) => user.click(screen.getByRole('button', { name: `${formName}-on-clear` }));

describe('BudgetAgencyGroup defaulting and clearing', () => {
    let user;

    beforeEach(() => {
        user = userEvent.setup();
        jest.clearAllMocks();
        render(<Harness />);
    });

    it('defaults Agency to All when a Budget Function is chosen first', async () => {
        await choose(user, FORM.budgetFunction, 'Transportation');

        expect(budgetInput()).toHaveValue('Transportation');
        expect(agencyInput()).toHaveValue('All');
    });

    it('defaults Budget Function to All when an Agency is chosen first', async () => {
        await choose(user, FORM.agency, 'Department of Agency');

        expect(agencyInput()).toHaveValue('Department of Agency');
        expect(budgetInput()).toHaveValue('All');
    });

    it('clears an auto-defaulted Agency when the Budget Function is cleared', async () => {
        await choose(user, FORM.budgetFunction, 'Transportation');
        await clear(user, FORM.budgetFunction);

        expect(budgetInput()).toHaveValue('');
        expect(agencyInput()).toHaveValue('');
    });

    it('keeps a user-chosen Agency when the Budget Function is cleared', async () => {
        await choose(user, FORM.budgetFunction, 'Transportation');
        await choose(user, FORM.agency, 'Department of Agency');
        await clear(user, FORM.budgetFunction);

        expect(budgetInput()).toHaveValue('');
        expect(agencyInput()).toHaveValue('Department of Agency');
    });

    it('clears an auto-defaulted Budget Function when the Agency is cleared', async () => {
        await choose(user, FORM.agency, 'Department of Agency');
        await clear(user, FORM.agency);

        expect(agencyInput()).toHaveValue('');
        expect(budgetInput()).toHaveValue('');
    });

    // Regression: ComboBox used to call the first-render clear handler, which always
    // saw an empty Budget Function and wiped it.
    it('keeps a user-chosen Budget Function when an auto-defaulted Agency is cleared', async () => {
        await choose(user, FORM.budgetFunction, 'Transportation');
        await clear(user, FORM.agency);

        expect(agencyInput()).toHaveValue('');
        expect(budgetInput()).toHaveValue('Transportation');
    });

    it('keeps a user-chosen "All" Budget Function when the Agency is cleared', async () => {
        await choose(user, FORM.budgetFunction, 'All');
        await choose(user, FORM.agency, 'Department of Agency');
        await clear(user, FORM.agency);

        expect(agencyInput()).toHaveValue('');
        expect(budgetInput()).toHaveValue('All');
    });

    it('resets the dependent lists when filters are cleared', async () => {
        await choose(user, FORM.budgetFunction, 'Transportation');
        expect(setBudgetSubfunctionList).toHaveBeenLastCalledWith('400');

        await clear(user, FORM.budgetFunction);
        expect(setBudgetSubfunctionList).toHaveBeenLastCalledWith('');

        await choose(user, FORM.agency, 'Department of Agency');
        expect(setFederalAccountList).toHaveBeenLastCalledWith('001');

        await clear(user, FORM.agency);
        expect(setFederalAccountList).toHaveBeenLastCalledWith('');
    });
});
