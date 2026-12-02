/**
 * StayInTouch.jsx
 * Created by Brian Petway 08/22/22
 */

import React from 'react';
import { useDispatch } from 'react-redux';
import { showModal } from '../../redux/actions/modal/modalActions';
import { FlexGridRow, FlexGridCol, Button } from 'data-transparency-ui';
import PropTypes from "prop-types";
import Analytics from '../../helpers/analytics/Analytics';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const propTypes = {
    pageName: PropTypes.string.isRequired
};

const StayInTouch = ({ pageName }) => {
    const dispatch = useDispatch();

    const trackLinkSignUp = () => Analytics.event({
        event: 'stay-in-touch',
        category: pageName,
        action: 'Link',
        label: 'sign-up'
    });
    const trackLinkLearnMore = () => Analytics.event({
        event: 'stay-in-touch',
        category: pageName,
        action: 'Link',
        label: 'learn-more'
    });
    const trackLinkSurvey = () => Analytics.event({
        event: 'stay-in-touch',
        category: pageName,
        action: 'Survey',
        label: 'survey'
    });

    const handleSignUp = () => {
        trackLinkSignUp();
        window.location.href = `mailto:join-usaspending@lists.fiscal.treasury.gov?subject=${encodeURIComponent("Yes! I'd like to receive updates.")}`;
    };
    const handleLearnMore = () => {
        trackLinkLearnMore();
        window.open("/featured-content", "_self");
    };
    const handleSurveyClick = () => {
        trackLinkSurvey();
        dispatch(showModal("https://eex-survey.voc.ttecgov.us/se/0ADFD0F60B14B90A"));
    };

    return (
        <section className="stay-in-touch__section">
            <FlexGridRow className="stay-in-touch__container-row" hasGutter gutterSize="lg">
                <FlexGridCol
                    className="stay-in-touch__title-col"
                    mobile={12}
                    tablet={12}
                    desktop={3}>
                    <FlexGridRow className="stay-in-touch__title-row">
                        <div className="stay-in-touch__icon-container">
                            <FontAwesomeIcon icon="paper-plane" />
                        </div>
                        <div className="stay-in-touch__title">
                            Stay in touch
                        </div>
                    </FlexGridRow>
                </FlexGridCol>
                <FlexGridCol
                    className="stay-in-touch__second-row-container"
                    mobile={12}
                    tablet={12}
                    desktop={3}>
                    <div className="stay-in-touch__second-row-title">
                        Your USAspending ideas
                    </div>
                    <div className="stay-in-touch__second-row-text">
                        We&#39;re looking for your ideas! Tell us what you want to see on USAspending.gov.
                    </div>
                    <div className="stay-in-touch__second-row-link">
                        <Button
                            copy="Tell Us"
                            buttonTitle="Tell Us"
                            buttonSize="md"
                            onClick={handleSurveyClick}
                            buttonType="text"
                            backgroundColor="light"
                            imageAlignment="right"
                            textAlignment="left"
                            image={<FontAwesomeIcon icon="arrow-right" style={{ height: '16px', width: '14px' }} />} />
                    </div>
                </FlexGridCol>
                <FlexGridCol
                    className="stay-in-touch__second-row-container"
                    mobile={12}
                    tablet={12}
                    desktop={3}>
                    <div className="stay-in-touch__second-row-title">
                        How to search USAspending.gov
                    </div>
                    <div className="stay-in-touch__second-row-text">
                        Learn how you can search for federal spending in your area with our new Featured Content.
                    </div>
                    <div className="stay-in-touch__second-row-link">
                        <Button
                            copy="Learn More"
                            onClick={handleLearnMore}
                            buttonTitle="Learn More"
                            buttonSize="md"
                            buttonType="text"
                            backgroundColor="light"
                            textAlignment="left"
                            imageAlignment="right"
                            image={<FontAwesomeIcon icon="arrow-right" style={{ height: '16px', width: '14px' }} />} />
                    </div>
                </FlexGridCol>
                <FlexGridCol
                    className="stay-in-touch__second-row-container"
                    mobile={12}
                    tablet={12}
                    desktop={3}>
                    <div className="stay-in-touch__second-row-title">
                        Sign up for release notes
                    </div>
                    <div className="stay-in-touch__second-row-text">
                        Get release notes to your inbox to keep up with what&#39;s new on USAspending.gov.
                    </div>
                    <div className="stay-in-touch__second-row-link">
                        <Button
                            copy="Sign Up"
                            buttonTitle="Sign Up"
                            buttonSize="md"
                            onClick={handleSignUp}
                            buttonType="text"
                            backgroundColor="light"
                            imageAlignment="right"
                            textAlignment="left"
                            image={<FontAwesomeIcon icon="arrow-right" style={{ height: '16px', width: '14px' }} />} />
                    </div>
                </FlexGridCol>
            </FlexGridRow>
        </section>
    );
};

StayInTouch.propTypes = propTypes;
export default StayInTouch;
