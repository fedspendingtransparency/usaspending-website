/**
 * Account.jsx
 * Created by Kevin Li 3/17/17
 */

import React from 'react';
import PropTypes from 'prop-types';
import { FlexGridRow, FlexGridCol } from 'data-transparency-ui';
import { useDispatch, useSelector } from 'react-redux';

import * as MetaTagHelper from '../../helpers/metaTagHelper';
import { getBaseUrl, handleShareOptionClick } from '../../helpers/socialShare';

import PageWrapper from '../../components/sharedComponents/PageWrapper';
import ShareIcon508 from '../../components/sharedComponents/buttons/ShareIcon508';
import ProfileBackLink from '../../components/sharedComponents/ProfileBackLink';

import AccountOverview from './AccountOverview';
import SearchSidebar from './SearchSidebar';
import SearchResults from './SearchResults';
import { showModal } from '../../redux/actions/modal/modalActions';

const propTypes = {
    currentFiscalYear: PropTypes.string
};

const Account = ({ currentFiscalYear }) => {
    const dispatch = useDispatch();
    const account = useSelector((state) => state.account.account);

    const accountSymbol = `${account.agency_identifier}-${account.main_account_code}`;
    const fedAccountSlug = `federal_account/${accountSymbol}`;

    const handleShareDispatch = (url) => {
        dispatch(showModal(url));
    };
    const handleShare = (name, slug) => {
        handleShareOptionClick(name, slug, {
            subject: `USAspending.gov Federal Account Profile: ${account.title}`,
            body: `View the spending activity of this federal account on USAspending.gov: ${getBaseUrl(slug)}`
        }, handleShareDispatch);
    };

    return (
        <PageWrapper
            pageName="Federal Account Profile"
            classNames="usa-da-account-page"
            title={`Federal Account Symbol: ${accountSymbol}`}
            metaTagProps={account ? MetaTagHelper.federalAccountPageMetaTags(account) : {}}
            toolBarComponents={[
                <ShareIcon508
                    url={getBaseUrl(fedAccountSlug)}
                    onShareOptionClick={(name) => handleShare(name, fedAccountSlug)}
                    key={fedAccountSlug} />
            ]}>
            <main
                id="main-content"
                className="main-content">
                <ProfileBackLink
                    label="Back to Federal Account Profile Page"
                    url="/federal_account" />
                <FlexGridRow className="fed-account-content__row">
                    <FlexGridCol className="fed-account-content__col">
                        <AccountOverview account={account} currentFiscalYear={currentFiscalYear} />
                        <div className="filter-results">
                            <SearchSidebar />
                            <SearchResults showNote={account.parent_agency_toptier_code === '097'} />
                        </div>
                    </FlexGridCol>
                </FlexGridRow>
            </main>
        </PageWrapper>
    );
};

Account.propTypes = propTypes;
export default Account;
