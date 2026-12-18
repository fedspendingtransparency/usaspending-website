/**
 * BudgetAgencyGroup.jsx
 * Created by JD House 5/28/2026
 */

import React, { memo, useState } from 'react';
import { FlexGridRow, FlexGridCol } from 'data-transparency-ui';
import PropTypes from 'prop-types';
import { Link } from 'react-router';

import ComboBox from 'components/sharedComponents/ComboBox';
import useRequestAgenciesList from 'hooks/useRequestAgenciesList';
import useRequestBudgetFunctionList from 'containers/bulkDownload/accounts/useRequestBudgetFunctionList';
import useRequestBudgetSubfunctionList from 'containers/bulkDownload/accounts/useRequestBudgetSubfunctionList';
import useRequestFederalAccountList from 'containers/bulkDownload/accounts/useRequestFederalAccountList';
import FilterSectionTitle from 'components/bulkDownload/FilterSelectionTitle';

const propTypes = {
    updateFilter: PropTypes.func,
    accounts: PropTypes.object
};

const BudgetAgencyGroup = memo(function BudgetAgencyGroup({
    updateFilter,
    accounts
}) {
    // whether the agency was picked by the user (vs. defaulted to "All" by a budget function pick)
    const [hasSelectedAgency, setHasSelectedAgency] = useState(false);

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

    const agenciesOptions = agenciesArray.map(({
        name,
        toptier_agency_id: id,
        toptier_code: code
    }) => (
        { text: name, value: code ? id.toString() : `${id}-disabled`, fedCode: code }
    ));

    // the dependent lists are derived from the selected filters in redux, not mirrored in local state
    const selectedBudgetFunction = budgetFunction.code === 'all' ? '' : budgetFunction.code;
    const selectedAgencyCode = agency.id === 'all' ?
        '' :
        agenciesOptions.find((option) => option.value === agency.id)?.fedCode ?? '';

    const { data: budgetSubfunctions } = useRequestBudgetSubfunctionList(selectedBudgetFunction);

    const { data: federalAccounts } = useRequestFederalAccountList(selectedAgencyCode);

    // Budget Functions
    const budgetOptions = budgetFunctions.map((option) => (
        {
            text: option.budget_function_title,
            id: option.budget_function_code,
            value: option.budget_function_code
        }
    ));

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
    const subBudgetOptions = budgetSubfunctions.map((option) => (
        {
            text: `${option.budget_subfunction_title} - ${option.budget_subfunction_code}`,
            id: option.budget_subfunction_code,
            value: option.budget_subfunction_code
        }
    ));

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
        setHasSelectedAgency(true);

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

    // Federal Accout options
    const federalAccountOptions = federalAccounts.map(({
        account_name: name,
        account_number: number,
        account_id: id
    }) => (
        {
            text: `${number} - ${name}`,
            id: id,
            value: `${id.toString()}`
        }
    ));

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

    const handleClear = (type) => {
        switch (type) {
            case 'budgetFunction':
                updateFilter('budgetFunction', {
                    code: '',
                    title: 'Select a Budget Function'
                });
                updateFilter('budgetSubfunction', {
                    code: '',
                    title: 'Select a Budget Sub-Function'
                });

                if (!hasSelectedAgency || agency.id === 'all') {
                    // Agency was set by default with budgetFunction click
                    // clear Agency too.
                    updateFilter('agency', {
                        id: '',
                        name: 'Select an Agency'
                    });
                }
                break;

            case 'budgetSubfunction':
                updateFilter('budgetSubfunction', {
                    code: '',
                    title: 'Select a Budget Sub-Function'
                });
                break;

            case 'agency':
                updateFilter('federalAccount', {
                    id: '',
                    name: 'Select a Federal Account'
                });
                updateFilter('agency', {
                    id: '',
                    name: 'Select an Agency'
                });
                if (selectedBudgetFunction === '') {
                    // Budget Function was set by default with agency click
                    // clear Budget Function too.
                    updateFilter('budgetFunction', {
                        code: '',
                        title: 'Select a Budget Function'
                    });
                }
                break;

            case 'federalAccount':
                updateFilter('federalAccount', {
                    id: '',
                    name: 'Select a Federal Account'
                });
                break;

            default:
                return null;
        }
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
                        onClearSelect={() => handleClear('budgetFunction')}
                        defaultValue={budgetFunction.code ? budgetFunction.title : ''}
                        filterInput={budgetFunction.code !== 'all'}
                        placeholder="Select budget Function" />
                </FlexGridCol>
                <FlexGridCol className="download-filter__col" mobile={12} tablet={6} desktop={6}>
                    <ComboBox
                        optionsArray={subBudgetOptions}
                        onSelect={handleBudgetSubfunctionSelect}
                        label="Budget Sub-Function"
                        formName="download-filter__budget-sub-function"
                        placeholder="Select budget sub-function"
                        onClearSelect={() => handleClear('budgetSubfunction')}
                        defaultValue={budgetSubfunction?.code ? budgetSubfunction.title : ''}
                        filterInput={budgetSubfunction?.code !== 'all'}
                        disabled={subBudgetOptions.length <= 1} />
                </FlexGridCol>

                <FlexGridCol className="download-filter__col" mobile={12} tablet={6} desktop={6}>
                    <ComboBox
                        optionsArray={agenciesOptions}
                        onSelect={handleAgencySelect}
                        label="Agency"
                        formName="download-filter__agency"
                        onClearSelect={() => handleClear('agency')}
                        defaultValue={agency.id ? agency.name : ''}
                        filterInput={agency.id !== 'all'}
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
                        onClearSelect={() => handleClear('federalAccount')}
                        defaultValue={federalAccount?.id ? federalAccount.name : ''}
                        filterInput={federalAccount?.id !== 'all'}
                        disabled={federalAccountOptions.length <= 1} />
                </FlexGridCol>
            </FlexGridRow>
        </div>
    );
});

BudgetAgencyGroup.propTypes = propTypes;
export default BudgetAgencyGroup;
