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
import { ALL, EMPTY } from 'redux/reducers/bulkDownload/accountFilterRules';

const ALL_OPTION = { text: 'All', id: ALL, value: ALL };

const propTypes = {
    selectFilter: PropTypes.func,
    clearFilter: PropTypes.func,
    accounts: PropTypes.object
};

const BudgetAgencyGroup = memo(function BudgetAgencyGroup({
    selectFilter,
    clearFilter,
    accounts
}) {
    const { budgetFunction, budgetSubfunction, agency, federalAccount } = accounts;

    const { data: agencies, isPlaceholderData } = useRequestAgenciesList('account_agencies', 0);

    const { data: budgetFunctions } = useRequestBudgetFunctionList();

    // Agency Options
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
    const selectedBudgetFunction = budgetFunction.code === ALL ? EMPTY : budgetFunction.code;
    const selectedAgencyCode = agency.id === ALL ?
        EMPTY :
        agenciesOptions.find((option) => option.value === agency.id)?.fedCode ?? EMPTY;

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

    const handleBudgetSelect = (e) => {
        e.preventDefault();
        selectFilter('budgetFunction', { code: e.target.value, title: e.target.name });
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

    const handleBudgetSubfunctionSelect = (e) => {
        e.preventDefault();
        selectFilter('budgetSubfunction', { code: e.target.value, title: e.target.name });
    };

    const handleAgencySelect = (e) => {
        e.preventDefault();
        selectFilter('agency', { id: e.target.value, name: e.target.name });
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

    const handleFederalAccountSelect = (e) => {
        e.preventDefault();
        selectFilter('federalAccount', { id: e.target.value, name: e.target.name });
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
                        onClearSelect={() => clearFilter('budgetFunction')}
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
                        onClearSelect={() => clearFilter('budgetSubfunction')}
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
                        onClearSelect={() => clearFilter('agency')}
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
                        onClearSelect={() => clearFilter('federalAccount')}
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
