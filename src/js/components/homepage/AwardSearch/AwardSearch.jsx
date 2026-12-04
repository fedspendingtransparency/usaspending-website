/**
 * AwardSearch.jsx
 * Created by Brian Petway 08/22/22
 */

import React, { useState, useEffect } from 'react';
import * as FiscalYearHelper from '../../../helpers/fiscalYearHelper';
import { FlexGridRow, FlexGridCol, CardContainer, CardButton, CardBody } from 'data-transparency-ui';
import { isCancel } from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { initialState as defaultFilters } from '../../../redux/reducers/search/searchFiltersReducer';
import { throttle } from 'lodash-es';
import GlossaryLink from '../../sharedComponents/GlossaryLink';
import { generateUrlHash } from "../../../helpers/searchHelper";
import globalConstants from "../../../GlobalConstants";
import Analytics from '../../../helpers/analytics/Analytics';
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Keyboard, A11y } from 'swiper/modules';
import homepageAwardSearchAwardSearchCommunities from 'img/homepage-award-search/award-search-communities.svg';
import homepageAwardSearchAwardSearchOverTime2x from 'img/homepage-award-search/award-search-over-time-2x.svg';
import homepageAwardSearchAwardSearchIndustry2x from 'img/homepage-award-search/award-search-industry-2x.svg';
import homepageAwardSearchAwardSearchPsc2x from 'img/homepage-award-search/award-search-psc-2x.svg';
import "swiper/css/bundle";
import "swiper/css";

const AwardSearch = () => {
    const [isDesktopXL, setDesktopXL] = useState(window.innerWidth >= 1400);
    const [isMobile, setMobile] = useState(window.innerWidth < 768);
    const [windowWidth, setWindowWidth] = useState(window.innerWidth);
    const [activeCardIndex, setActiveCardIndex] = useState(0);

    const placeOfPerformance = (
        <div aria-disabled={activeCardIndex !== 0}>
            Search spending to your community using Location filters like
            <div className="award-search__glossary"> Place of Performance</div>
            <GlossaryLink term="primary-place-of-performance" hidden={activeCardIndex !== 0} />
        </div>
    );
    const fiscalYear = (
        <div aria-disabled={activeCardIndex !== 1}>
            See spending data over time using our Time Period filters, like
            <div className="award-search__glossary"> Fiscal Year</div>
            <GlossaryLink term="fiscal-year-fy" hidden={activeCardIndex !== 1} />
        </div>
    );
    const naics = (
        <div aria-disabled={activeCardIndex !== 2}>
            Use the
            <div className="award-search__glossary"> North American Industry Classification System (NAICS)</div>
            <GlossaryLink term="naics" hidden={activeCardIndex !== 2} />
            filter to find spending by industry
        </div>
    );
    const psc = (
        <div aria-disabled={activeCardIndex !== 3}>
            From medical supplies to aircraft equipment, use
            <div className="award-search__glossary"> Product or Service Codes (PSCs)</div>
            <GlossaryLink term="product-or-service-code-psc" hidden={activeCardIndex !== 3} />
            to see what&apos;s being purchased
        </div>
    );

    useEffect(() => {
        const handleResize = throttle(() => {
            const newWidth = window.innerWidth;
            if (windowWidth !== newWidth) {
                setWindowWidth(newWidth);
                if (newWidth >= 1400) {
                    setDesktopXL(true);
                }
                else {
                    setDesktopXL(false);
                }

                if (newWidth < 768) {
                    setMobile(true);
                }
                else {
                    setMobile(false);
                }
            }
        }, 50);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [windowWidth]);

    const getSelectedSection = (section, rankType) => {
        const filterValue = {
            filters: {
                ...defaultFilters,
                selectedLocations: {
                    USA: {
                        filter: {
                            country: "USA"
                        },
                        display: {
                            title: "UNITED STATES",
                            entity: "Country",
                            standalone: "UNITED STATES"
                        },
                        identifier: "USA"
                    }
                }
            },
            version: globalConstants.REQUEST_VERSION
        };

        if (section === "map") {
            filterValue.filters.timePeriodFY = [(FiscalYearHelper.currentFiscalYear()).toString()];
        }
        else if (section === "time") {
            filterValue.filters.timePeriodFY =
                [(FiscalYearHelper.currentFiscalYear()).toString(),
                    (FiscalYearHelper.currentFiscalYear() - 1).toString(),
                    (FiscalYearHelper.currentFiscalYear() - 2).toString(),
                    (FiscalYearHelper.currentFiscalYear() - 3).toString(),
                    (FiscalYearHelper.currentFiscalYear() - 4).toString()];
        }
        else if (section === "categories" && rankType === "naics") {
            filterValue.filters.timePeriodFY = [FiscalYearHelper.currentFiscalYear().toString()];
        }
        else if (section === "categories" && rankType === "psc") {
            filterValue.filters.timePeriodFY = [FiscalYearHelper.currentFiscalYear().toString()];
        }

        let tempHash = generateUrlHash(filterValue);
        tempHash.promise
            .then((results) => {
                const hashData = results.data;
                if (rankType === "naics" || rankType === "psc") {
                    window.open(`/search?hash=${encodeURIComponent(hashData.hash)}&section=${encodeURIComponent(section)}&type=${encodeURIComponent(rankType)}`, "_self");
                }
                else if (section === "time") {
                    window.open(`/search?hash=${encodeURIComponent(hashData.hash)}&section=${encodeURIComponent(section)}&by=${encodeURIComponent("fiscal_year")}`, "_self");
                }
                else {
                    window.open(`/search?hash=${encodeURIComponent(hashData.hash)}&section=${encodeURIComponent(section)}`, "_self");
                }
                // operation has resolved
                tempHash = null;
            })
            .catch((error) => {
                console.log(error);
                if (isCancel(error)) {
                    // Got cancelled
                }
                else if (error.response) {
                    // Errored out but got response, toggle noAward flag
                    this.hash = null;
                }
                else {
                    // Request failed
                    tempHash = null;
                    console.log(error);
                }
            });
    };

    const trackClick = (buttonName) => Analytics.event({
        event: 'homepage_search_award_data_section',
        category: 'Homepage',
        action: 'Link',
        label: `carousel ${buttonName}`
    });

    const handleGoToAdvancedSearch = (buttonName, rankType) => {
        getSelectedSection(buttonName, rankType);
        trackClick(buttonName);
    };

    const onSlideChange = (d) => {
        const currentIndex = d.realIndex;

        d.slides.forEach((slide, i) => {
            if (i === currentIndex) {
                slide.ariaHidden = false;
                setActiveCardIndex(currentIndex);
            }
            else {
                slide.ariaHidden = true;
            }
        });
    };

    return (
        <section className="award-search__section">
            <div style={{ justifyContent: "center" }} className="award-search__topdiv">
                <FlexGridRow className="grid-content">
                    {isDesktopXL &&
                        (
                            <>
                                <FlexGridCol desktop={4} tablet={12} mobile={12} className="award-search__col1">
                                    <div className="award-search__overline-div">
                                        <span
                                            className="fa-layers fa-fw award-search__span">
                                            <FontAwesomeIcon icon="search" size="sm" style={{ height: '12px', width: '12px' }} />
                                        </span>
                                        <p className="award-search__overline">SEARCH AWARD DATA</p>
                                    </div>
                                    <h2 className="award-search__header">Search data on federal award spending</h2>
                                    <p className="award-search__subtext">Find information on awards such as contracts, grants, and loans based on location, industry, and more.</p>
                                </FlexGridCol>
                                <FlexGridCol desktop={8} tablet={12} mobile={12} className="award-search__col2">
                                    <Swiper
                                        a11y
                                        centeredSlides
                                        navigation
                                        watchslidesvisibility="true"
                                        slidesPerView="auto"
                                        spaceBetween={40}
                                        modules={[Keyboard, A11y, Navigation]}
                                        keyboard
                                        style={{ alignItems: "middle" }}
                                        onSlideChange={onSlideChange}>
                                        <SwiperSlide
                                            tabIndex={activeCardIndex === 0 ? 0 : -1}
                                            className="award-search__slide award-search__card1"
                                            style={{ marginBottom: "20px" }}>
                                            <CardContainer variant="elevated" size="lg">
                                                <CardBody
                                                    headline="Federal Spending to Communities"
                                                    text={placeOfPerformance}>
                                                    <div className="award-search__image">
                                                        <img src="img/homepage-award-search/award-search-communities.svg" alt="" role="presentation" />
                                                    </div>
                                                    <CardButton
                                                        onlyPerformAction
                                                        text="View spending by state"
                                                        variant="primary"
                                                        textAlignment="center"
                                                        action={() => {
                                                            handleGoToAdvancedSearch("map");
                                                        }}
                                                        disabled={activeCardIndex !== 0} />
                                                </CardBody>
                                            </CardContainer>
                                        </SwiperSlide>
                                        <SwiperSlide
                                            tabIndex={activeCardIndex === 1 ? 0 : -1}
                                            className="award-search__slide award-search__card2"
                                            style={{ marginBottom: "20px" }}>
                                            <CardContainer variant="elevated" size="lg">
                                                <CardBody
                                                    headline="Federal Spending Over Time"
                                                    text={fiscalYear}>
                                                    <div className="award-search__image">
                                                        <img src="img/homepage-award-search/award-search-over-time-2x.svg" alt="" role="presentation" />
                                                    </div>
                                                    <CardButton
                                                        onlyPerformAction
                                                        text="View spending by fiscal year"
                                                        variant="primary"
                                                        textAlignment="center"
                                                        action={() => {
                                                            handleGoToAdvancedSearch("time");
                                                        }}
                                                        disabled={activeCardIndex !== 1} />
                                                </CardBody>
                                            </CardContainer>
                                        </SwiperSlide>
                                        <SwiperSlide
                                            tabIndex={activeCardIndex === 2 ? 0 : -1}
                                            className="award-search__slide award-search__card3"
                                            style={{ marginBottom: "20px" }}>
                                            <CardContainer variant="elevated" size="lg">
                                                <CardBody
                                                    headline="Federal Spending by Industry"
                                                    text={naics}>
                                                    <div className="award-search__image">
                                                        <img src="img/homepage-award-search/award-search-industry-2x.svg" alt="" role="presentation" />
                                                    </div>
                                                    <CardButton
                                                        onlyPerformAction
                                                        text="View spending by industry"
                                                        variant="primary"
                                                        textAlignment="center"
                                                        action={() => {
                                                            handleGoToAdvancedSearch("categories", "naics");
                                                        }}
                                                        disabled={activeCardIndex !== 2} />
                                                </CardBody>
                                            </CardContainer>
                                        </SwiperSlide>
                                        <SwiperSlide
                                            tabIndex={activeCardIndex === 3 ? 0 : -1}
                                            className="award-search__slide award-search__card1"
                                            style={{ marginBottom: "20px" }}>
                                            <CardContainer variant="elevated" size="lg">
                                                <CardBody
                                                    headline="Federal Spending by Product or Service"
                                                    text={psc}>
                                                    <div className="award-search__image">
                                                        <img src="img/homepage-award-search/award-search-psc-2x.svg" alt="" role="presentation" />
                                                    </div>
                                                    <CardButton
                                                        onlyPerformAction
                                                        text="View spending by product or service"
                                                        variant="primary"
                                                        textAlignment="center"
                                                        action={() => {
                                                            handleGoToAdvancedSearch("categories", "psc");
                                                        }}
                                                        disabled={activeCardIndex !== 3} />
                                                </CardBody>
                                            </CardContainer>
                                        </SwiperSlide>
                                    </Swiper>
                                </FlexGridCol>
                            </>
                        )}
                    {!isDesktopXL && (
                        <>
                            <FlexGridRow desktop={9} tablet={12} mobile={12}>
                                <FlexGridCol desktop={9} tablet={12} mobile={12} className="award-search__col1">
                                    <div className="award-search__overline-div">
                                        <span
                                            className="fa-layers fa-fw award-search__span">
                                            <FontAwesomeIcon icon="search" size="sm" style={{ height: '12px', width: '12px' }} />
                                        </span>
                                        <p className="award-search__overline">AWARD SEARCH</p>
                                    </div>
                                    <h2 className="award-search__header">Search data on federal award spending</h2>
                                    <p className="award-search__subtext">Find information on awards such as contracts, grants, and loans based on location, industry, and more.</p>
                                </FlexGridCol>
                            </FlexGridRow>
                            <FlexGridCol desktop={8} tablet={12} mobile={12} className="award-search__col2" style={{ width: "100%", margin: "auto" }}>
                                <Swiper
                                    a11y
                                    centeredSlides
                                    pagination={isMobile}
                                    navigation={!isMobile}
                                    watchslidesvisibility="true"
                                    slidesPerView="auto"
                                    spaceBetween={40}
                                    modules={[Keyboard, A11y, Pagination, Navigation]}
                                    keyboard
                                    className="award-search__swiper"
                                    onSlideChange={onSlideChange}>
                                    <SwiperSlide
                                        tabIndex={activeCardIndex === 0 ? 0 : -1}
                                        className="award-search__slide"
                                        style={{ marginBottom: "20px" }}>
                                        <CardContainer className="award-search__card1" variant="elevated" size={isMobile ? "sm" : "lg"}>
                                            <CardBody
                                                headline="Federal Spending to Communities"
                                                text={placeOfPerformance}>
                                                <div className="award-search__image">
                                                    <img src={homepageAwardSearchAwardSearchCommunities} alt="" role="presentation" />
                                                </div>
                                                <CardButton
                                                    onlyPerformAction
                                                    text="View spending by state"
                                                    variant="primary"
                                                    textAlignment="center"
                                                    backgroundColor="dark"
                                                    action={() => {
                                                        handleGoToAdvancedSearch("map");
                                                    }}
                                                    disabled={activeCardIndex !== 0} />
                                            </CardBody>
                                        </CardContainer>
                                    </SwiperSlide>
                                    <SwiperSlide
                                        tabIndex={activeCardIndex === 1 ? 0 : -1}
                                        className="award-search__slide award-search__card2"
                                        style={{ marginBottom: "20px" }}>
                                        <CardContainer className="award-search__card2" variant="elevated" size={isMobile ? "sm" : "lg"}>
                                            <CardBody
                                                headline="Federal Spending Over Time"
                                                text={fiscalYear}>
                                                <div className="award-search__image">
                                                    <img src={homepageAwardSearchAwardSearchOverTime2x} alt="" role="presentation" />
                                                </div>
                                                <CardButton
                                                    onlyPerformAction
                                                    text="View spending by fiscal year"
                                                    variant="primary"
                                                    action={() => {
                                                        handleGoToAdvancedSearch("time");
                                                    }}
                                                    disabled={activeCardIndex !== 1} />
                                            </CardBody>
                                        </CardContainer>
                                    </SwiperSlide>
                                    <SwiperSlide
                                        tabIndex={activeCardIndex === 2 ? 0 : -1}
                                        className="award-search__slide award-search__card3"
                                        style={{ marginBottom: "20px" }}>
                                        <CardContainer className="award-search__card3" variant="elevated" size={isMobile ? "sm" : "lg"}>
                                            <CardBody
                                                headline="Federal Spending by Industry"
                                                text={naics}>
                                                <div className="award-search__image">
                                                    <img src={homepageAwardSearchAwardSearchIndustry2x} alt="" role="presentation" />
                                                </div>
                                                <CardButton
                                                    onlyPerformAction
                                                    text="View spending by industry"
                                                    variant="primary"
                                                    action={() => {
                                                        handleGoToAdvancedSearch("categories", "naics");
                                                    }}
                                                    disabled={activeCardIndex !== 2} />
                                            </CardBody>
                                        </CardContainer>
                                    </SwiperSlide>
                                    <SwiperSlide
                                        tabIndex={activeCardIndex === 3 ? 0 : -1}
                                        className="award-search__slide award-search__card4"
                                        style={{ marginBottom: "20px" }}>
                                        <CardContainer className="award-search__card4" variant="elevated" size={isMobile ? "sm" : "lg"}>
                                            <CardBody
                                                headline="Federal Spending by Product or Service"
                                                text={psc}>
                                                <div className="award-search__image">
                                                    <img src={homepageAwardSearchAwardSearchPsc2x} alt="" role="presentation" />
                                                </div>
                                                <CardButton
                                                    onlyPerformAction
                                                    text="View spending by product or service"
                                                    variant="primary"
                                                    action={() => {
                                                        handleGoToAdvancedSearch("categories", "psc");
                                                    }}
                                                    disabled={activeCardIndex !== 3} />
                                            </CardBody>
                                        </CardContainer>
                                    </SwiperSlide>
                                </Swiper>
                            </FlexGridCol>
                        </>
                    )}
                </FlexGridRow>
            </div>
        </section>
    );
};

export default AwardSearch;
