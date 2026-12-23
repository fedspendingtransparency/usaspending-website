/**
 * FeaturedContentArticlePage.jsx
 * Created by Andrea Blackwell 9/11/2025
 **/

import React, { useState, useEffect, useMemo } from 'react';
import { FlexGridCol, FlexGridRow, ErrorMessage } from 'data-transparency-ui';
import { throttle } from 'lodash-es';
import { Navigate, useLocation } from 'react-router';

import { homePageMetaTags } from 'helpers/metaTagHelper';
import PageWrapper from 'components/sharedComponents/PageWrapper';
import { mediumScreen, tabletScreen } from 'dataMapping/shared/mobileBreakpoints';
import { transformString, getPrimaryFill, CustomA, CustomImg } from 'helpers/featuredContent/featuredContentHelper';
import GlossaryLink from 'components/sharedComponents/GlossaryLink';
import FeaturedContentArticleSidebar from './FeaturedContentArticleSidebar';
import articles from '../../../config/featuredContent/featuredContentMetadata';
import FeaturedContentHeader from './FeaturedContentHeader';

require('pages/featuredContent/featuredContent.scss');

const components = {
    GlossaryLink,
    a: CustomA,
    img: CustomImg
};

const FeaturedContentArticle = () => {
    const [windowWidth, setWindowWidth] = useState(0);
    const [isTablet, setIsTablet] = useState(
        window.innerWidth < mediumScreen && window.innerWidth >= tabletScreen
    );
    const [isMobile, setIsMobile] = useState(window.innerWidth < tabletScreen);
    const location = useLocation();
    const parts = location.pathname.split('/');
    const lastPortion = parts[parts.length - 1];

    const chosenArticle = useMemo(
        () => articles.find((article) => transformString(article.title) === lastPortion) ?? null,
        [lastPortion]
    );
    const isFound = chosenArticle !== null;
    const isInfographicTemplate = Boolean(chosenArticle?.isInfographicTemplate);
    const sections = useMemo(() => {
        if (!chosenArticle) return [];
        const labels = chosenArticle.sections ?? [];
        if (labels.length === 0) return [{ section: '', label: '' }];
        return labels.map((label) => ({ section: transformString(label), label }));
    }, [chosenArticle]);

    const [loadedContent, setLoadedContent] = useState({ slug: null, Component: null, failed: false });
    const slug = chosenArticle?.slug;
    const isCurrentContent = Boolean(slug) && loadedContent.slug === slug;
    const MarkdownContent = isCurrentContent ? loadedContent.Component : null;
    const contentFailed = isCurrentContent && loadedContent.failed;
    // tied to the article it was chosen in, so navigating to another article starts with no active section
    const [activeSectionState, setActiveSectionState] = useState({ slug: null, section: null });
    const activeSection = activeSectionState.slug === slug ? activeSectionState.section : null;

    const jumpToSection = (section = '') => {
        // find the section in dom
        const sectionDom = document.querySelector(`#featured-content-article-${section}`);
        if (!sectionDom) return;

        setActiveSectionState({ slug, section });

        // add offsets
        const sectionTop = sectionDom.offsetTop;

        window.scrollTo({
            top: sectionTop + 60,
            left: 0,
            behavior: 'smooth'
        });
    };

    useEffect(() => {
        const handleResize = throttle(() => {
            if (windowWidth !== window.innerWidth) {
                setWindowWidth(window.innerWidth);
                setIsTablet(window.innerWidth < mediumScreen && window.innerWidth >= tabletScreen);
                setIsMobile(window.innerWidth < tabletScreen);
            }
        }, 100);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [windowWidth]);

    useEffect(() => {
        if (!slug) return undefined;

        // if the article changes (or the page unmounts) before the import resolves, the result is thrown away, so a
        // slow earlier import can no longer overwrite the article that is on screen now
        let cancelled = false;
        const fetchMarkdown = async () => {
            try {
                const file = await import(`../../../content/featuredContent/${slug}.mdx`);
                if (!cancelled) setLoadedContent({ slug, Component: file.default || file, failed: false });
            }
            catch (e) {
                // a missing file or a failed chunk load: say so instead of leaving the page body blank
                if (!cancelled) {
                    console.error(`Error loading featured content article "${slug}"`, e);
                    setLoadedContent({ slug, Component: null, failed: true });
                }
            }
        };
        fetchMarkdown();
        return () => {
            cancelled = true;
        };
    }, [slug]);

    const setNoHeader = () => {
        if (!isFound) return false;
        return !isInfographicTemplate;
    };

    // These are called as functions (not rendered as <Hero />): a component defined inside this function is a new
    // component type on every render, so React would unmount and remount the whole article on each state update.
    const renderHero = () => {
        if (isInfographicTemplate) return <></>;

        return (
            <FeaturedContentHeader
                isMobile={isMobile}
                isTablet={isTablet}
                chosenArticle={chosenArticle} />
        );
    };

    const renderInfographicHero = () => {
        if (isInfographicTemplate) {
            return (
                <div className="infographic-featured-content__header-block">
                    <span
                        className={`featured-content__label ${chosenArticle?.black_text ? 'black-text' : ''}`}
                        style={{ backgroundColor: getPrimaryFill(chosenArticle) }}>
                        {chosenArticle?.taxonomy}
                    </span>
                </div>
            );
        }

        return <></>;
    };

    const renderArticle = () => {
        if (contentFailed) return <ErrorMessage />;
        if (chosenArticle && typeof MarkdownContent === 'function') {
            return <MarkdownContent components={components} />;
        }
        return <></>;
    };

    const pageContent = () => {
        if (!isFound) return <ErrorMessage />;

        return (
            <>
                {renderHero()}
                <FlexGridRow desktop={12} className="grid-content featured-content__article-body">
                    <FlexGridCol tablet={12} mobile={12} desktop={8}>
                        {renderInfographicHero()}
                        <h1 className="featured-content__article-title">
                            {chosenArticle?.title}
                        </h1>
                        <div className="featured-content__last-updated">
                            Last Updated: {chosenArticle?.created_date}
                        </div>
                        {renderArticle()}
                    </FlexGridCol>
                    <FeaturedContentArticleSidebar chosenArticle={chosenArticle} />
                </FlexGridRow>
            </>
        );
    };

    return (
        <>
            {chosenArticle?.hidden && <Navigate to="/404" />}
            <PageWrapper
                pageName="featured-content-article"
                classNames="featured-content-page"
                noHeader={setNoHeader()}
                backgroundColor={isInfographicTemplate ? getPrimaryFill(chosenArticle) : 'rgb(26, 68, 128)'}
                sections={sections}
                activeSection={activeSection}
                jumpToSection={jumpToSection}
                inPageNav={
                    isInfographicTemplate &&
                    sections?.length > 2 &&
                    chosenArticle &&
                    typeof MarkdownContent === 'function'
                }
                metaTagProps={{ ...homePageMetaTags }}
                rootMargin="-240px 0px 0px 0px">
                <main
                    id="main-content"
                    className="main-content featured-content">
                    {pageContent()}
                </main>
            </PageWrapper>
        </>
    );
};

export default FeaturedContentArticle;
