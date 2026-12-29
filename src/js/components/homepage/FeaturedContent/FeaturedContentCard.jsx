/**
 * FeaturedContentCard.jsx
 * Created by Josue Aguilar 10/30/25
 */

import React from 'react';
import PropTypes from "prop-types";
import { CardBody, CardContainer, CardHero, FlexGridCol } from "data-transparency-ui";

import Analytics from "../../../helpers/analytics/Analytics";
import ExternalLink from "../../../components/sharedComponents/ExternalLink";

const trackHomePageLink = (
    title,
    event = 'homepage_featured_content_links',
    category = 'Homepage',
    action = 'Link'
) => {
    if (title) {
        Analytics.event({
            label: title,
            event,
            category,
            action
        });
    }
};

const propTypes = {
    url: PropTypes.string.isRequired,
    fill: PropTypes.string.isRequired,
    img: PropTypes.string.isRequired,
    taxonomy: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    externalLink: PropTypes.bool
};

const FeaturedContentCard = ({
    url, title, fill, img, taxonomy, externalLink = false
}) => {
    const content = () => (
        <CardContainer variant="outline" size="md">
            <CardHero
                fill={fill}
                variant="expanded"
                img={img} />
            <CardBody
                overline={taxonomy?.toUpperCase()}
                headline={(
                    <div>
                        {title}
                    </div>
                )}>
            </CardBody>
        </CardContainer>
    );

    return (
        <FlexGridCol width={12} desktop={6} tablet={6} mobile={12}>
            {externalLink ?
                (
                    <ExternalLink isCard url={url}>
                        {content()}
                    </ExternalLink>
                ) :
                (
                    <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackHomePageLink(title)}
                        className="featured-content__section--link">
                        {content()}
                    </a>
                )}
        </FlexGridCol>
    );
};

FeaturedContentCard.propTypes = propTypes;
export default FeaturedContentCard;
