/**
 * Hero.jsx
 * Created by Brian Petway 03/22
 */

import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import { QAT, LLM_HEADER_VALUE } from 'GlobalConstants';
import useQueryParams from 'hooks/useQueryParams';
import { throttle } from 'lodash-es';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from 'data-transparency-ui';
import { mediumScreen } from 'dataMapping/shared/mobileBreakpoints';
import Analytics from 'helpers/analytics/Analytics';
import AnimatedHeading from './AnimatedHeading';
import { setSmartAssistIsVisible } from 'redux/actions/search/searchViewActions';
import NLSearchGovSpending from 'components/search/naturalLanguage/NLSearchGovSpending';
import NLHeroSearch from 'components/search/naturalLanguage/NLHeroSearch';

const Hero = () => {
    const [isPaused, setIsPaused] = useState(false);
    const [windowWidth, setWindowWidth] = useState(0);
    const [isLargeScreen, setIsLargeScreen] = useState(window.innerWidth >= mediumScreen);
    const smartAssistIsVisible = useSelector((state) => state.searchView.smartAssistIsVisible);
    const query = useQueryParams();
    const dispatch = useDispatch();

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
    const history = useNavigate();
    const handleSearch = () => {
        trackSearchLink();
        history('/search');
    };
    const handleDataSources = () => {
        trackAboutLink();
        const path = `/data-sources`;
        history(path);
    };

    const keyPressHandler = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            setIsPaused((previousIsPaused) => !previousIsPaused);
        }
    };

    useEffect(() => {
        const handleResize = throttle(() => {
            const newWidth = window.innerWidth;
            if (windowWidth !== newWidth) {
                setWindowWidth(newWidth);
                setIsLargeScreen(newWidth >= mediumScreen);
            }
        }, 50);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [windowWidth]);

    useEffect(() => {
        if (QAT || (Object.prototype.hasOwnProperty.call(query, 'smart-assist') && query['smart-assist'] === LLM_HEADER_VALUE)) {
            dispatch(setSmartAssistIsVisible(true));
        }
    }, []);

    return (
        <section className="homepage-hero">
            <div className="homepage-hero-content">
                {smartAssistIsVisible ?
                    (
                        <NLHeroSearch />
                    ) :
                    (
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
                                                onClick={() => {
                                                    setIsPaused((previousIsPaused) => !previousIsPaused);
                                                }}
                                                onKeyPress={(e) => {
                                                    keyPressHandler(e);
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
                    )}
            </div>
            <div className="homepage-hero-graphic-container">
                {isLargeScreen && (
                    <div className="homepage-hero-graphic">
                        <div className="hero__graphic-layer-background">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/desktop/hero-graphic-background-mountains@2x.webp"
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-bridge">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/desktop/hero-graphic-background-bridge@2x.webp"
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-buildings">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/desktop/hero-graphic-background-left-hill@2x.webp"
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-windmills">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/desktop/hero-graphic-background-right-hill@2x.webp"
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-foreground">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/desktop/hero-graphic-foreground@2x.webp"
                                alt="" />
                        </div>
                    </div>
                )}
                {!isLargeScreen && (
                    <div className="homepage-hero-graphic">
                        <div className="hero__graphic-layer-windmills">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/mobile/mobile-hero-graphic-background-right-hill@2x.webp"
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-background">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/mobile/mobile-hero-graphic-background-left-hill@2x.webp"
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-foreground">
                            <img
                                role="presentation"
                                src="../../../../img/homepage-hero/mobile/mobile-hero-graphic-foreground@2x.webp"
                                alt="" />
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
};

export default Hero;
