/**
 * DefaultHero.jsx
 * Extracted from Hero.jsx (original by Brian Petway 03/22)
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from 'data-transparency-ui';
import Analytics from 'helpers/analytics/Analytics';
import AnimatedHeading from './AnimatedHeading';

const DefaultHero = () => {
    const [isPaused, setIsPaused] = useState(false);
    const navigate = useNavigate();

    const trackSearchLink = () => Analytics.event({
        event: 'homepage_start_searching_awards',
        category: 'Homepage',
        action: 'Link',
        label: 'search'
    });
    const trackAboutLink = () => Analytics.event({
        event: 'homepage_link',
        category: 'Homepage',
        action: 'Link',
        label: 'about'
    });

    const handleSearch = () => {
        trackSearchLink();
        navigate('/search');
    };
    const handleDataSources = () => {
        trackAboutLink();
        navigate('/data-sources');
    };

    const togglePaused = () => setIsPaused((previousIsPaused) => !previousIsPaused);

    return (
        <>
            <AnimatedHeading paused={isPaused} />
            <div className="hero__lower-wrapper">
                <div className="hero__center-content-wrapper">
                    <div className="hero__center-content">
                        <div className="hero__button-container">
                            <Button
                                buttonSize="lg"
                                copy="Start Searching Awards"
                                buttonTitle="Start Searching Awards"
                                buttonType="primary"
                                backgroundColor="light"
                                onClick={handleSearch} />
                            <Button
                                buttonSize="lg"
                                copy="Learn About USAspending.gov"
                                buttonTitle="Learn About USAspending.gov"
                                buttonType="secondary"
                                backgroundColor="light"
                                onClick={handleDataSources} />
                        </div>
                        <div className="hero__text-container">
                            <p>
                                USAspending is the official open data source of federal spending information, <br />including information about federal awards such as contracts, grants, and loans.
                            </p>
                        </div>
                        <div className="hero__pause-button-container">
                            {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
                            <a
                                className="hero__pause-button"
                                role="button"
                                tabIndex="0"
                                onClick={togglePaused}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        togglePaused();
                                    }
                                }}>
                                { isPaused ?
                                    <><FontAwesomeIcon icon="play" width={10} />&nbsp;&nbsp;Play text animation</> :
                                    <><FontAwesomeIcon icon="pause" width={10} />&nbsp;&nbsp;Pause text animation</>}
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default DefaultHero;
