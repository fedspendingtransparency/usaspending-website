/**
 * furtherReadingHelper.js
 *
 * Builds the links for the Smart Assist "further reading" section. The API sends identifiers only,
 * so every path is built here.
 */

import { RESPONSE_TYPE } from '../../../components/search/collapsibleSidebar/NLConstants';
import { URLifyStateName } from '../../../features/state/stateHelper';

export const getFurtherReadingResult = (data = []) => (
    data.find((event) => event?.type === RESPONSE_TYPE.FURTHER_READING)?.result ?? {}
);

/**
 * @param {object} result the `result` of the further_reading event
 * @param {object} topTierCodeToSlug mapping of toptier agency code to agency page slug
 * @returns {array} links of { key, label, path } for pages, or { key, label, glossarySlug } for glossary terms;
 * entities that can't be linked are left out
 */
export const buildFurtherReadingLinks = (result = {}, topTierCodeToSlug = {}) => {
    const links = [];

    (result.states ?? []).forEach((state) => {
        if (!state.name) return;
        links.push({
            key: `state-${state.code}`,
            label: `${state.name} state profile`,
            path: `/state/${URLifyStateName(state.name)}/latest`
        });
    });

    (result.agencies ?? []).forEach((agency) => {
        const slug = topTierCodeToSlug[agency.toptier_code];
        // not every agency has a profile page
        if (!slug) return;
        links.push({
            key: `agency-${agency.toptier_code}`,
            label: `${agency.name} agency profile`,
            path: `/agency/${slug}`
        });
    });

    (result.recipients ?? []).forEach((recipient) => {
        links.push({
            key: `recipient-${recipient.recipient_hash}-${recipient.recipient_level}`,
            label: `${recipient.name} recipient profile`,
            path: `/recipient/${recipient.recipient_hash}-${recipient.recipient_level}/latest`
        });
    });

    (result.federal_accounts ?? []).forEach((account) => {
        links.push({
            key: `federal-account-${account.account_code}`,
            label: `${account.name} federal account`,
            path: `/federal_account/${account.account_code}`
        });
    });

    (result.glossary_terms ?? []).forEach((term) => {
        links.push({
            key: `glossary-${term.slug}`,
            label: `Glossary: ${term.term}`,
            // opened over the current page rather than navigating to it
            glossarySlug: term.slug
        });
    });

    return links;
};
