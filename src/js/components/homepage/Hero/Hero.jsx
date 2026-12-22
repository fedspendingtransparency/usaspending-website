/**
 * Hero.jsx
 * Created by Brian Petway 03/22
 */

import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { throttle } from 'lodash-es';
import { mediumScreen } from '../../../dataMapping/shared/mobileBreakpoints';
import homepageHeroMobileMobileHeroGraphicBackgroundRightHill2x from 'img/homepage-hero/mobile/mobile-hero-graphic-background-right-hill@2x.webp';
import homepageHeroMobileMobileHeroGraphicBackgroundLeftHill2x from 'img/homepage-hero/mobile/mobile-hero-graphic-background-left-hill@2x.webp';
import homepageHeroMobileMobileHeroGraphicForeground2x from 'img/homepage-hero/mobile/mobile-hero-graphic-foreground@2x.webp';
import { QAT, LLM_HEADER_VALUE } from 'GlobalConstants';
import useQueryParams from 'hooks/useQueryParams';
import { setSmartAssistIsVisible } from 'redux/actions/search/searchViewActions';
import NLHeroSearch from 'components/search/naturalLanguage/NLHeroSearch';
import DefaultHero from './DefaultHero';

const Hero = () => {
    const [windowWidth, setWindowWidth] = useState(0);
    const [isLargeScreen, setIsLargeScreen] = useState(window.innerWidth >= mediumScreen);
    const smartAssistIsVisible = useSelector((state) => state.searchView.smartAssistIsVisible);
    const query = useQueryParams();
    const dispatch = useDispatch();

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

    // derived during render so the hero never flashes the default content first
    const isSmartAssistEnabled = QAT || query?.['smart-assist'] === LLM_HEADER_VALUE;
    const showSmartAssist = smartAssistIsVisible || isSmartAssistEnabled;

    // other pages (sidebar, mobile filters) read the flag from redux
    useEffect(() => {
        if (isSmartAssistEnabled) {
            dispatch(setSmartAssistIsVisible(true));
        }
    }, [isSmartAssistEnabled, dispatch]);

    return (
        // the default hero (no Smart Assist) is a fixed 700px tall; with Smart Assist the stylesheet height is left alone
        // remove when we deploy
        <section className="homepage-hero" style={showSmartAssist ? undefined : { height: '700px', overflow: 'hidden' }}>
            <div className="homepage-hero-content">
                {showSmartAssist ? <NLHeroSearch /> : <DefaultHero />}
            </div>
            <div className="homepage-hero-graphic-container">
                {isLargeScreen && (
                    <div className="homepage-hero-graphic" style={showSmartAssist ? undefined : { height: '700px' }}>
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
                    <div className="homepage-hero-graphic" style={showSmartAssist ? undefined : { height: '700px' }}>
                        <div className="hero__graphic-layer-windmills">
                            <img
                                role="presentation"
                                src={homepageHeroMobileMobileHeroGraphicBackgroundRightHill2x}
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-background">
                            <img
                                role="presentation"
                                src={homepageHeroMobileMobileHeroGraphicBackgroundLeftHill2x}
                                alt="" />
                        </div>
                        <div className="hero__graphic-layer-foreground">
                            <img
                                role="presentation"
                                src={homepageHeroMobileMobileHeroGraphicForeground2x}
                                alt="" />
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
};

export default Hero;
