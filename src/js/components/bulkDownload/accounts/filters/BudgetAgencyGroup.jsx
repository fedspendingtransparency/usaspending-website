/**
 * BudgetAgencyGroup.jsx
 * Created by JD House 5/28/2026
 */

import React, { memo, useMemo } from 'react';
import { FlexGridRow, FlexGridCol } from 'data-transparency-ui';
import PropTypes from 'prop-types';
import { Link } from 'react-router';

import ComboBox from 'components/sharedComponents/ComboBox';
import useRequestAgenciesList from 'hooks/useRequestAgenciesList';
import useRequestBudgetFunctionList from 'containers/bulkDownload/accounts/useRequestBudgetFunctionList';
import useRequestBudgetSubfunctionList from 'containers/bulkDownload/accounts/useRequestBudgetSubfunctionList';
import useRequestFederalAccountList from 'containers/bulkDownload/accounts/useRequestFederalAccountList';
import FilterSectionTitle from 'components/bulkDownload/FilterSelectionTitle';

const ALL = 'all';
const EMPTY = '';

const ALL_OPTION = { text: 'All', id: ALL, value: ALL };

// These objects are stored by reference in Redux, so they are frozen to guard
// against accidental mutation.

// Value each filter resets to when cleared.
const CLEARED = Object.freeze({
    budgetFunction: Object.freeze({ code: EMPTY, title: 'Select a Budget Function' }),
    budgetSubfunction: Object.freeze({ code: EMPTY, title: 'Select a Budget Sub-Function' }),
    agency: Object.freeze({ id: EMPTY, name: 'Select an Agency' }),
    federalAccount: Object.freeze({ id: EMPTY, name: 'Select a Federal Account' })
});

// `isDefault` marks a value the app filled in automatically (not chosen by the user),
// so it can be undone when the filter it was defaulted for is cleared.
const DEFAULT_BUDGET_FUNCTION = Object.freeze({ code: ALL, title: 'All', isDefault: true });
const DEFAULT_BUDGET_SUBFUNCTION = Object.freeze({ code: ALL, title: 'All' });
const DEFAULT_AGENCY = Object.freeze({ id: ALL, name: 'All', isDefault: true });
const DEFAULT_FEDERAL_ACCOUNT = Object.freeze({ id: ALL, name: 'All' });

const propTypes = {
    updateFilter: PropTypes.func,
    accounts: PropTypes.object
};

const BudgetAgencyGroup = memo(function BudgetAgencyGroup({
    updateFilter,
    accounts
}) {
    const { budgetFunction, budgetSubfunction, agency, federalAccount } = accounts;

    const { data: agencies, isPlaceholderData } = useRequestAgenciesList('account_agencies', 0);

    const { data: budgetFunctions } = useRequestBudgetFunctionList();

    // Agency Options
    let agenciesArray = [{ name: 'All', toptier_agency_id: 'all', toptier_code: 'all' }];

    Object.entries(agencies).forEach(([key, value]) => {
        const title = {
            name: key === 'cfoAgencies' ? 'CFO AGENCIES' : 'OTHER AGENCIES',
            toptier_agency_id: key,
            toptier_code: null
        };
        agenciesArray = [...agenciesArray, title, ...value];
    });

    const agenciesOptions = useMemo(() => [
        { text: 'All', value: ALL, fedCode: ALL },
        ...Object.entries(agencies).flatMap(([key, list]) => [
            // group header; ComboBox renders values containing "disabled" as non-selectable
            {
                text: key === 'cfoAgencies' ? 'CFO AGENCIES' : 'OTHER AGENCIES',
                value: `${key}-disabled`,
                fedCode: null
            },
            ...list.map(({ name, toptier_agency_id: id, toptier_code: code }) => (
                { text: name, value: id.toString(), fedCode: code }
            ))
        ])
    ], [agencies]);

    // the dependent lists are derived from the selected filters in redux, not mirrored in local state
    const selectedBudgetFunction = budgetFunction.code === 'all' ? '' : budgetFunction.code;
    const selectedAgencyCode = agency.id === 'all' ?
        '' :
        agenciesOptions.find((option) => option.value === agency.id)?.fedCode ?? '';

    const { data: budgetSubfunctions } = useRequestBudgetSubfunctionList(selectedBudgetFunction);

    const { data: federalAccounts } = useRequestFederalAccountList(selectedAgencyCode);

    // Options
    const budgetOptions = useMemo(() => [
        ALL_OPTION,
        ...budgetFunctions.map((option) => ({
            text: option.budget_function_title,
            id: option.budget_function_code,
            value: option.budget_function_code
        }))
    ], [budgetFunctions]);

    // add default to the beginning of options array.
    budgetOptions.unshift({ text: 'All', id: 'all', value: 'all' });

    const handleBudgetSelect = (e) => {
        e.preventDefault();
        const target = e.target;
        updateFilter('budgetFunction', {
            code: target.value,
            title: target.name
        });

        if (agency.id === '') {
            updateFilter('agency', {
                id: 'all',
                name: 'All'
            });
        }

        // sub-functions only exist for a specific budget function
        updateFilter('budgetSubfunction', target.value === 'all' ?
            { code: '', title: 'Select a Budget Sub-Function' } :
            { code: 'all', title: 'All' });
    };

    // Sub Budget Functions
    const subBudgetOptions = useMemo(() => [
        ALL_OPTION,
        ...budgetSubfunctions.map((option) => ({
            text: `${option.budget_subfunction_title} - ${option.budget_subfunction_code}`,
            id: option.budget_subfunction_code,
            value: option.budget_subfunction_code
        }))
    ], [budgetSubfunctions]);

    // add default to the beginning of options array.
    subBudgetOptions.unshift({ text: 'All', id: 'all', value: 'all' });

    const handleBudgetSubfunctionSelect = (e) => {
        e.preventDefault();
        const target = e.target;
        updateFilter('budgetSubfunction', {
            code: target.value,
            title: target.name
        });
    };

    const handleAgencySelect = (e) => {
        e.preventDefault();
        const target = e.target;

        updateFilter('agency', {
            id: target.value,
            name: target.name
        });

        if (budgetFunction.code === '') {
            updateFilter('budgetFunction', {
                code: 'all',
                title: 'All'
            });
        }

        if (target.value === 'all') {
            updateFilter('federalAccount', {
                id: '',
                name: 'Select a Federal Account'
            });
        }
        else {
            updateFilter('federalAccount', {
                id: 'all',
                name: 'All'
            });
        }
    };

    // Federal Account options
    const federalAccountOptions = useMemo(() => [
        ALL_OPTION,
        ...federalAccounts.map(({
            account_name: name,
            account_number: number,
            account_id: id
        }) => ({
            text: `${number} - ${name}`,
            id,
            value: id.toString()
        }))
    ], [federalAccounts]);

    // add default to the beginning of options array.
    federalAccountOptions.unshift({ text: 'All', id: 'all', value: 'all' });

    const handleFederalAccountSelect = (e) => {
        e.preventDefault();
        const target = e.target;
        updateFilter('federalAccount', {
            id: target.value,
            name: target.name
        });
    };

    // Clear handlers
    const clearBudgetFunction = () => {
        updateFilter('budgetFunction', CLEARED.budgetFunction);

        // Agency was defaulted by choosing a budget function; undo it too.
        if (agency.isDefault) {
            updateFilter('agency', CLEARED.agency);
        }
    };

    const clearBudgetSubfunction = () => {
        updateFilter('budgetSubfunction', CLEARED.budgetSubfunction);
    };

    const clearAgency = () => {
        updateFilter('agency', CLEARED.agency);

        // Budget function was defaulted by choosing an agency; undo it too.
        if (budgetFunction.isDefault) {
            updateFilter('budgetFunction', CLEARED.budgetFunction);
        }
    };

    const clearFederalAccount = () => {
        updateFilter('federalAccount', CLEARED.federalAccount);
    };

    return (
        <div className="download-filter">
            <div className="budget-agency-heading__container">
                <FilterSectionTitle type="budget" />
                <p className="download-filter__subtitle">
                    The federal budget is divided into categories known as&nbsp;
                    <Link to="/download_center/custom_account_data?glossary=budget-function">
                        budget functions
                    </Link>
                    . Select Budget Function and/or Budget Sub-function to view spending by these categories.
                </p>
                <p className="download-filter__subtitle">
                    The federal budget can also be divided by government&nbsp;
                    <Link to="/download_center/custom_account_data?glossary=agency">
                        agency
                    </Link>
                    . Select Agency to view spending distributed to a particular agency.
                </p>
            </div>
            <FlexGridRow className="download-filter__container">
                <FlexGridCol className="download-filter__col" mobile={12} tablet={6} desktop={6}>
                    <ComboBox
                        optionsArray={budgetOptions}
                        onSelect={handleBudgetSelect}
                        label="Budget Function"
                        formName="download-filter__budget-function"
                        onClearSelect={clearBudgetFunction}
                        defaultValue={budgetFunction.code ? budgetFunction.title : EMPTY}
                        filterInput={budgetFunction.code !== ALL}
                        placeholder="Select budget function" />
                </FlexGridCol>
                <FlexGridCol className="download-filter__col" mobile={12} tablet={6} desktop={6}>
                    <ComboBox
                        optionsArray={subBudgetOptions}
                        onSelect={handleBudgetSubfunctionSelect}
                        label="Budget Sub-Function"
                        formName="download-filter__budget-sub-function"
                        placeholder="Select budget sub-function"
                        onClearSelect={clearBudgetSubfunction}
                        defaultValue={budgetSubfunction?.code ? budgetSubfunction.title : EMPTY}
                        filterInput={budgetSubfunction?.code !== ALL}
                        disabled={subBudgetOptions.length <= 1} />
                </FlexGridCol>
                <FlexGridCol className="download-filter__col" mobile={12} tablet={6} desktop={6}>
                    <ComboBox
                        optionsArray={agenciesOptions}
                        onSelect={handleAgencySelect}
                        label="Agency"
                        formName="download-filter__agency"
                        onClearSelect={clearAgency}
                        defaultValue={agency.id ? agency.name : EMPTY}
                        filterInput={agency.id !== ALL}
                        placeholder="Select agency"
                        disabled={isPlaceholderData} />
                </FlexGridCol>
                <FlexGridCol className="download-filter__col" mobile={12} tablet={6} desktop={6}>
                    <ComboBox
                        optionsArray={federalAccountOptions}
                        onSelect={handleFederalAccountSelect}
                        label="Federal Account"
                        formName="download-filter__federal-account"
                        placeholder="Select federal account"
                        onClearSelect={clearFederalAccount}
                        defaultValue={federalAccount?.id ? federalAccount.name : EMPTY}
                        filterInput={federalAccount?.id !== ALL}
                        disabled={federalAccountOptions.length <= 1} />
                </FlexGridCol>
            </FlexGridRow>
        </div>
    );
});

BudgetAgencyGroup.propTypes = propTypes;
export default BudgetAgencyGroup;
