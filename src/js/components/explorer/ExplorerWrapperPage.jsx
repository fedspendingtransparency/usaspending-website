/**
 * ExplorerLanding.jsx
 * Created by Kevin Li 8/16/17
 */

import React from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';

import { explorerPageMetaTags } from '../../helpers/metaTagHelper';
import { getBaseUrl, handleShareOptionClick } from '../../helpers/socialShare';
import PageWrapper from '../../components/sharedComponents/PageWrapper';
import ShareIcon508 from '../../components/sharedComponents/buttons/ShareIcon508';
import { showModal } from '../../redux/actions/modal/modalActions';

const propTypes = {
    children: PropTypes.element,
    showShareIcon: PropTypes.bool
};

import 'pages/explorer/explorerPage.scss';

const slug = 'explorer';
const emailSubject = 'USAspending.gov Federal Spending Explorer';

const ExplorerWrapperPage = ({
    showShareIcon = false,
    children
}) => {
    const dispatch = useDispatch();
    const handleShareDispatch = (url) => {
        dispatch(showModal(url));
    };
    const handleShare = (name) => {
        handleShareOptionClick(name, slug, {
            subject: emailSubject,
            body: `View the Spending Explorer on USAspending.gov: ${getBaseUrl(slug)}`
        }, handleShareDispatch);
    };

    return (
        <PageWrapper
            pageName="Spending Explorer"
            classNames="usa-da-explorer-page"
            title="Spending Explorer"
            metaTagProps={explorerPageMetaTags}
            toolBarComponents={showShareIcon ?
                [
                    <ShareIcon508
                        onShareOptionClick={handleShare}
                        url={getBaseUrl(slug)}
                        key={slug} />
                ] :
                []}>
            <main
                id="main-content"
                className="main-content">
                {children}
            </main>
        </PageWrapper>
    );
};

ExplorerWrapperPage.propTypes = propTypes;

export default ExplorerWrapperPage;
