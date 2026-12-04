/**
 * NLFurtherReading.jsx
 */

import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router';
import useAgencySlugs from '../../../hooks/useAgencySlugs';
import { buildFurtherReadingLinks, getFurtherReadingResult } from '../../../helpers/search/naturalLanguage/furtherReadingHelper';
import { showSlideout } from '../../../helpers/slideoutHelper';
import Analytics from '../../../helpers/analytics/Analytics';

const propTypes = {
    data: PropTypes.array
};

const NLFurtherReading = ({ data }) => {
    const [, topTierCodeToSlug, , slugsLoading] = useAgencySlugs();

    const result = useMemo(() => getFurtherReadingResult(data), [data]);
    const links = useMemo(
        () => buildFurtherReadingLinks(result, topTierCodeToSlug),
        [result, topTierCodeToSlug]
    );

    // Agency links can't be built until the agency slugs load. Show nothing until then so that all of the
    // links appear together instead of filling in one at a time.
    const waitingOnAgencySlugs = slugsLoading && result.agencies?.length > 0;

    if (waitingOnAgencySlugs || !links.length) return null;

    const trackClick = (label) => Analytics.event({
        category: 'Smart Assist - Further Reading',
        action: 'Link Clicked',
        label
    });

    return (
        <div className="sidebar-body-row sidebar-further-reading">
            <h3 className="sidebar-further-reading__title">Further reading</h3>
            <p className="sidebar-further-reading__description">Learn more about what you searched for. Profile pages open in a new tab.</p>
            <ul className="sidebar-further-reading__list">
                {links.map((link) => (
                    <li key={link.key}>
                        {link.glossarySlug ? (
                            <button
                                type="button"
                                className="sidebar-further-reading__glossary-link"
                                onClick={() => {
                                    trackClick(`glossary: ${link.glossarySlug}`);
                                    showSlideout('glossary', { url: link.glossarySlug });
                                }}>
                                {link.label}
                            </button>
                        ) : (
                            <Link
                                to={link.path}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => trackClick(link.path)}>
                                {link.label}
                            </Link>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
};

NLFurtherReading.propTypes = propTypes;
export default NLFurtherReading;
