/**
 * ProgramActivityQuery.jsx
 * Created by michaelbray on 4/17/17.
 */

import { translateFrontendIDToPrimaryKeys } from './_programActivityTranslator';

const programActivityField = 'program_activity__id';

const spendingOverTimeField =
    `treasury_account_identifier__program_balances__${programActivityField}`;
const spendingByCategoryField = programActivityField;
const awardField = `financial_set__${programActivityField}`;

export const commonQuery = (field, values) => ({
    field,
    operation: 'in',
    value: values
});

export const buildBalancesProgramActivityQuery = (values, idMap) =>
    commonQuery(spendingOverTimeField, translateFrontendIDToPrimaryKeys(values, idMap));

export const buildCategoriesProgramActivityQuery = (values, idMap) =>
    commonQuery(spendingByCategoryField, translateFrontendIDToPrimaryKeys(values, idMap));

export const buildAwardsProgramActivityQuery = (values, idMap) =>
    commonQuery(awardField, translateFrontendIDToPrimaryKeys(values, idMap));
