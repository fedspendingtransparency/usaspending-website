/**
 * @jest-environment jsdom
 *
 * BudgetAgencyGroup-test.jsx
 */

/* eslint-disable react/prop-types */
import React, { useReducer } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { render, screen, waitFor, fireEvent } from 'test-utils';
import * as BulkDownloadHelper from 'helpers/bulkDownloadHelper';
import bulkDownloadReducer, { initialState } from 'redux/reducers/bulkDownload/bulkDownloadReducer';
import { clearAccountFilter, selectAccountFilter } from 'redux/actions/bulkDownload/bulkDownloadActions';
import BudgetAgencyGroup from 'components/bulkDownload/accounts/filters/BudgetAgencyGroup';
import { mockAgencies, mockBudgetFunctions, mockBudgetSubfunctions } from '../../../../containers/bulkDownload/mockData';

jest.mock('helpers/bulkDownloadHelper');

const mockFedAccounts = [
    { account_id: 1, account_name: 'Salaries', account_number: '012-0001' },
    { account_id: 2, account_name: 'Expenses', account_number: '012-0002' }
];

const initialAccounts = initialState.accounts;

const resolved = (data) => ({ promise: Promise.resolve({ data }), cancel: jest.fn() });

// stands in for the redux-backed container, running the real reducer
const Harness = ({ startingAccounts = initialAccounts }) => {
    const [state, dispatch] = useReducer(bulkDownloadReducer, { ...initialState, accounts: startingAccounts });

    return (
        <>
            <button
                type="button"
                onClick={() => dispatch({ type: 'CLEAR_DOWNLOAD_FILTERS', dataType: 'accounts' })}>
                reset filters
            </button>
            <BudgetAgencyGroup
                accounts={state.accounts}
                selectFilter={(name, value) => dispatch(selectAccountFilter(name, value))}
                clearFilter={(name) => dispatch(clearAccountFilter(name))} />
        </>
    );
};

const input = (label) => screen.getByLabelText(label);
const openCombo = (formName) => fireEvent.click(screen.getByLabelText(`${formName}-on-toggle`));
const pick = (formName, text) => {
    openCombo(formName);
    fireEvent.click(screen.getByText(text));
};
const clear = (formName) => fireEvent.click(screen.getByLabelText(`${formName}-on-clear`));

const BUDGET = 'download-filter__budget-function';
const AGENCY = 'download-filter__agency';

const setup = async (props) => {
    render(<Harness {...props} />);
    // the agency box is disabled while its list is a placeholder
    await waitFor(() => expect(input('Agency')).not.toBeDisabled());
    await waitFor(() => expect(BulkDownloadHelper.requestBudgetFunctionList).toHaveBeenCalled());
};

beforeEach(() => {
    jest.clearAllMocks();
    BulkDownloadHelper.requestAgenciesList.mockImplementation(() => resolved({ agencies: mockAgencies }));
    BulkDownloadHelper.requestBudgetFunctionList.mockImplementation(() => resolved({ results: mockBudgetFunctions }));
    BulkDownloadHelper.requestBudgetSubfunctionList.mockImplementation(() => resolved({ results: mockBudgetSubfunctions }));
    BulkDownloadHelper.requestFederalAccountList.mockImplementation(() => resolved({ results: mockFedAccounts, hasNext: false }));
});

describe('BudgetAgencyGroup', () => {
    describe('on mount', () => {
        it('requests the agency and budget function lists, but no dependent lists', async () => {
            await setup();

            expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenCalledWith({ type: 'account_agencies', agency: 0 });
            expect(BulkDownloadHelper.requestBudgetFunctionList).toHaveBeenCalledTimes(1);
            expect(BulkDownloadHelper.requestBudgetSubfunctionList).not.toHaveBeenCalled();
            expect(BulkDownloadHelper.requestFederalAccountList).not.toHaveBeenCalled();
        });

        it('disables the agency box until the agency list has loaded', async () => {
            render(<Harness />);

            expect(input('Agency')).toBeDisabled();
            await waitFor(() => expect(input('Agency')).not.toBeDisabled());
        });

        it('groups agencies under CFO and Other headings', async () => {
            await setup();

            openCombo(AGENCY);

            expect(screen.getByText('CFO AGENCIES')).toBeInTheDocument();
            expect(screen.getByText('OTHER AGENCIES')).toBeInTheDocument();
            expect(screen.getByText('Agency 1')).toBeInTheDocument();
            expect(screen.getByText('Agency 4')).toBeInTheDocument();
        });

        it('keeps the sub-function and federal account boxes disabled', async () => {
            await setup();

            expect(input('Budget Sub-Function')).toBeDisabled();
            expect(input('Federal Account')).toBeDisabled();
        });
    });

    describe('selecting a budget function', () => {
        it('requests its sub-functions and defaults the filters', async () => {
            await setup();

            pick(BUDGET, 'Department of Robots');

            await waitFor(() => {
                expect(BulkDownloadHelper.requestBudgetSubfunctionList).toHaveBeenCalledWith({ budget_function: '023' });
            });
            expect(input('Budget Function')).toHaveValue('Department of Robots');
            // agency defaults to All, sub-function defaults to All
            expect(input('Agency')).toHaveValue('All');
            await waitFor(() => expect(input('Budget Sub-Function')).not.toBeDisabled());
            expect(input('Budget Sub-Function')).toHaveValue('All');
        });

        it('does not request sub-functions when "All" is chosen', async () => {
            await setup();

            pick(BUDGET, 'All');

            expect(input('Budget Function')).toHaveValue('All');
            expect(BulkDownloadHelper.requestBudgetSubfunctionList).not.toHaveBeenCalled();
        });

        it('stops requesting sub-functions once the budget function is cleared', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            await waitFor(() => expect(input('Budget Sub-Function')).not.toBeDisabled());

            clear(BUDGET);

            expect(input('Budget Function')).toHaveValue('');
            await waitFor(() => expect(input('Budget Sub-Function')).toBeDisabled());
        });

        it('resets a chosen sub-function when the budget function is cleared', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            await waitFor(() => expect(input('Budget Sub-Function')).not.toBeDisabled());
            pick('download-filter__budget-sub-function', 'Mock Department 1 - 032');

            clear(BUDGET);

            expect(input('Budget Sub-Function')).toHaveValue('');
        });
    });

    describe('selecting an agency', () => {
        it('requests federal accounts using the agency\'s toptier code', async () => {
            await setup();

            pick(AGENCY, 'Agency 1');

            await waitFor(() => {
                expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledWith('292', 1);
            });
            expect(input('Agency')).toHaveValue('Agency 1');
            await waitFor(() => expect(input('Federal Account')).not.toBeDisabled());
            expect(input('Federal Account')).toHaveValue('All');
        });

        it('defaults the budget function to All when none was chosen', async () => {
            await setup();

            pick(AGENCY, 'Agency 1');

            expect(input('Budget Function')).toHaveValue('All');
        });

        it('lists the agency\'s federal accounts as options', async () => {
            await setup();
            pick(AGENCY, 'Agency 1');
            await waitFor(() => expect(input('Federal Account')).not.toBeDisabled());

            openCombo('download-filter__federal-account');

            expect(screen.getByText('012-0001 - Salaries')).toBeInTheDocument();
            expect(screen.getByText('012-0002 - Expenses')).toBeInTheDocument();
        });

        it('requests nothing when "All" agencies is chosen', async () => {
            await setup();

            pick(AGENCY, 'All');

            expect(input('Agency')).toHaveValue('All');
            expect(BulkDownloadHelper.requestFederalAccountList).not.toHaveBeenCalled();
            expect(input('Federal Account')).toBeDisabled();
        });

        it('empties the federal account list and filter when the agency is cleared', async () => {
            await setup();
            pick(AGENCY, 'Agency 1');
            await waitFor(() => expect(input('Federal Account')).not.toBeDisabled());

            clear(AGENCY);

            expect(input('Agency')).toHaveValue('');
            expect(input('Federal Account')).toHaveValue('');
            await waitFor(() => expect(input('Federal Account')).toBeDisabled());
        });
    });

    describe('selecting dependent filters', () => {
        it('picks a sub-function and clears it back to empty', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            await waitFor(() => expect(input('Budget Sub-Function')).not.toBeDisabled());

            pick('download-filter__budget-sub-function', 'Mock Department 1 - 032');
            expect(input('Budget Sub-Function')).toHaveValue('Mock Department 1 - 032');

            clear('download-filter__budget-sub-function');
            expect(input('Budget Sub-Function')).toHaveValue('');
            expect(input('Budget Function')).toHaveValue('Department of Robots');
        });

        it('resets the sub-function to All when the budget function changes', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            await waitFor(() => expect(input('Budget Sub-Function')).not.toBeDisabled());
            pick('download-filter__budget-sub-function', 'Mock Department 1 - 032');
            expect(input('Budget Sub-Function')).toHaveValue('Mock Department 1 - 032');

            pick(BUDGET, 'Department of Robots 2');

            expect(input('Budget Sub-Function')).toHaveValue('All');
            await waitFor(() => {
                expect(BulkDownloadHelper.requestBudgetSubfunctionList).toHaveBeenCalledWith({ budget_function: '052' });
            });
        });

        it('picks a federal account and clears it back to empty', async () => {
            await setup();
            pick(AGENCY, 'Agency 1');
            await waitFor(() => expect(input('Federal Account')).not.toBeDisabled());

            pick('download-filter__federal-account', '012-0001 - Salaries');
            expect(input('Federal Account')).toHaveValue('012-0001 - Salaries');

            clear('download-filter__federal-account');
            expect(input('Federal Account')).toHaveValue('');
            expect(input('Agency')).toHaveValue('Agency 1');
        });

        it('requests the new agency\'s federal accounts and resets the account to All when the agency changes', async () => {
            await setup();
            pick(AGENCY, 'Agency 1');
            await waitFor(() => expect(input('Federal Account')).not.toBeDisabled());
            pick('download-filter__federal-account', '012-0001 - Salaries');

            // the box filters its options by the current text, so retype before picking another agency
            fireEvent.change(input('Agency'), { target: { value: 'Agency 2' } });
            fireEvent.click(screen.getByText('Agency 2'));

            expect(input('Agency')).toHaveValue('Agency 2');
            expect(input('Federal Account')).toHaveValue('All');
            await waitFor(() => {
                expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledWith('123', 1);
            });
        });
    });

    describe('clearing filters', () => {
        it('also clears a budget function that was defaulted by picking an agency', async () => {
            await setup();
            pick(AGENCY, 'Agency 1');
            expect(input('Budget Function')).toHaveValue('All');

            clear(AGENCY);

            expect(input('Budget Function')).toHaveValue('');
        });

        it('keeps a budget function the user chose when the agency is cleared', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            pick(AGENCY, 'Agency 1');
            // the setup reached the intended state, so only the clear below can fail this test
            expect(input('Budget Function')).toHaveValue('Department of Robots');
            expect(input('Agency')).toHaveValue('Agency 1');

            clear(AGENCY);

            expect(input('Agency')).toHaveValue('');
            expect(input('Budget Function')).toHaveValue('Department of Robots');
        });

        it('keeps a budget function the user chose when an agency defaulted by it is cleared', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            clear(AGENCY);

            expect(input('Agency')).toHaveValue('');
            expect(input('Budget Function')).toHaveValue('Department of Robots');
        });

        it('keeps a user-chosen "All" budget function when the agency is cleared', async () => {
            await setup();
            pick(BUDGET, 'All');
            pick(AGENCY, 'Agency 1');
            clear(AGENCY);

            expect(input('Agency')).toHaveValue('');
            expect(input('Budget Function')).toHaveValue('All');
        });

        it('also clears an agency that was defaulted by picking a budget function', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            expect(input('Agency')).toHaveValue('All');

            clear(BUDGET);

            expect(input('Agency')).toHaveValue('');
        });

        it('keeps an agency the user chose when the budget function is cleared', async () => {
            await setup();
            pick(AGENCY, 'Agency 1');
            pick(BUDGET, 'Department of Robots');
            // the setup reached the intended state, so only the clear below can fail this test
            expect(input('Agency')).toHaveValue('Agency 1');
            expect(input('Budget Function')).toHaveValue('Department of Robots');

            clear(BUDGET);

            expect(input('Budget Function')).toHaveValue('');
            expect(input('Agency')).toHaveValue('Agency 1');
        });

        it('empties the dependent lists when the filters are reset from outside', async () => {
            await setup();
            pick(BUDGET, 'Department of Robots');
            pick(AGENCY, 'Agency 1');
            await waitFor(() => expect(input('Budget Sub-Function')).not.toBeDisabled());
            await waitFor(() => expect(input('Federal Account')).not.toBeDisabled());

            fireEvent.click(screen.getByText('reset filters'));

            await waitFor(() => expect(input('Budget Sub-Function')).toBeDisabled());
            expect(input('Federal Account')).toBeDisabled();
        });
    });

    describe('when filters are already set', () => {
        it('loads the dependent lists for the selected budget function and agency', async () => {
            await setup({
                startingAccounts: {
                    ...initialAccounts,
                    budgetFunction: { code: '023', title: 'Department of Robots' },
                    agency: { id: '123', name: 'Agency 1' }
                }
            });

            await waitFor(() => {
                expect(BulkDownloadHelper.requestBudgetSubfunctionList).toHaveBeenCalledWith({ budget_function: '023' });
                expect(BulkDownloadHelper.requestFederalAccountList).toHaveBeenCalledWith('292', 1);
            });
        });
    });

    describe('when the selected agency is not in the agency list', () => {
        it('requests no federal accounts and keeps the box disabled', async () => {
            await setup({
                startingAccounts: {
                    ...initialAccounts,
                    agency: { id: '999', name: 'Unknown Agency' }
                }
            });

            expect(BulkDownloadHelper.requestFederalAccountList).not.toHaveBeenCalled();
            expect(input('Federal Account')).toBeDisabled();
        });
    });

    describe('when the requests fail', () => {
        it('still renders with empty lists', async () => {
            const rejected = () => ({ promise: Promise.reject(new Error('request failed')), cancel: jest.fn() });
            BulkDownloadHelper.requestAgenciesList.mockImplementation(rejected);
            BulkDownloadHelper.requestBudgetFunctionList.mockImplementation(rejected);

            // no retries, so the failure settles right away (the default client would retry for seconds)
            const noRetry = new QueryClient({ defaultOptions: { queries: { retry: false } } });
            render(
                <QueryClientProvider client={noRetry}>
                    <Harness />
                </QueryClientProvider>
            );

            await waitFor(() => expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenCalled());
            // the failed agency request settles and re-enables the box, with nothing to choose from
            await waitFor(() => expect(input('Agency')).not.toBeDisabled());
            openCombo(AGENCY);
            // only the "All" option and the group headings remain; no real agencies
            expect(screen.queryByText('Agency 1')).not.toBeInTheDocument();
            expect(screen.queryByText('Agency 3')).not.toBeInTheDocument();
            expect(input('Budget Sub-Function')).toBeDisabled();
            expect(input('Federal Account')).toBeDisabled();
        });
    });
});
