/**
 * accountFilterRules.js
 * Pure rules for how the Budget Function / Sub-Function / Agency / Federal Account
 * filters of the account download affect one another.
 **/

export const ALL = 'all';
export const EMPTY = '';

// Value each filter resets to when cleared.
const CLEARED = Object.freeze({
    budgetFunction: Object.freeze({ code: EMPTY, title: 'Select a Budget Function' }),
    budgetSubfunction: Object.freeze({ code: EMPTY, title: 'Select a Budget Sub-Function' }),
    agency: Object.freeze({ id: EMPTY, name: 'Select an Agency' }),
    federalAccount: Object.freeze({ id: EMPTY, name: 'Select a Federal Account' })
});

// Value a filter is given when another filter's selection implies it.
const IMPLIED = Object.freeze({
    budgetFunction: Object.freeze({ code: ALL, title: 'All' }),
    budgetSubfunction: Object.freeze({ code: ALL, title: 'All' }),
    agency: Object.freeze({ id: ALL, name: 'All' }),
    federalAccount: Object.freeze({ id: ALL, name: 'All' })
});

// Which filters the app filled in automatically (not chosen by the user), so that
// clearing the filter they were implied by can undo them. Kept apart from the filter
// values so the values stay exactly what gets sent to the API.
export const initialDefaulted = Object.freeze({ budgetFunction: false, agency: false });

const isEmpty = (name, value) => (name === 'agency' || name === 'federalAccount' ?
    value.id === EMPTY :
    value.code === EMPTY);

const isAll = (name, value) => (name === 'agency' || name === 'federalAccount' ?
    value.id === ALL :
    value.code === ALL);

/**
 * The user picked `value` for the filter `name`.
 * @returns the next `accounts` state
 */
export const selectAccountFilter = (accounts, name, value) => {
    const next = {
        ...accounts,
        [name]: value,
        defaulted: { ...accounts.defaulted, [name]: false }
    };

    if (name === 'budgetFunction') {
        if (isEmpty('agency', accounts.agency)) {
            next.agency = IMPLIED.agency;
            next.defaulted.agency = true;
        }
        // sub-functions only exist for a specific budget function
        next.budgetSubfunction = isAll(name, value) ? CLEARED.budgetSubfunction : IMPLIED.budgetSubfunction;
    }
    else if (name === 'agency') {
        if (isEmpty('budgetFunction', accounts.budgetFunction)) {
            next.budgetFunction = IMPLIED.budgetFunction;
            next.defaulted.budgetFunction = true;
        }
        // federal accounts only exist for a specific agency
        next.federalAccount = isAll(name, value) ? CLEARED.federalAccount : IMPLIED.federalAccount;
    }

    return next;
};

/**
 * The user cleared the filter `name`.
 * @returns the next `accounts` state
 */
export const clearAccountFilter = (accounts, name) => {
    const next = {
        ...accounts,
        [name]: CLEARED[name],
        defaulted: { ...accounts.defaulted, [name]: false }
    };

    if (name === 'budgetFunction') {
        next.budgetSubfunction = CLEARED.budgetSubfunction;
        // the agency was implied by choosing a budget function; undo it too
        if (accounts.defaulted.agency) {
            next.agency = CLEARED.agency;
            next.defaulted.agency = false;
        }
    }
    else if (name === 'agency') {
        next.federalAccount = CLEARED.federalAccount;
        // the budget function was implied by choosing an agency; undo it too
        if (accounts.defaulted.budgetFunction) {
            next.budgetFunction = CLEARED.budgetFunction;
            next.budgetSubfunction = CLEARED.budgetSubfunction;
            next.defaulted.budgetFunction = false;
        }
    }

    return next;
};
