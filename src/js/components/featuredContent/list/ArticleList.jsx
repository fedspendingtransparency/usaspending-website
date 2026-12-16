/**
 * ArticleList.jsx
 * Created by Andrea Blackwell 9/15/25
 */

import React, { useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { FlexGridRow, FlexGridCol, Picker } from 'data-transparency-ui';
import { transformString, getPrimaryFill, getThumbnailPath } from 'helpers/featuredContent/featuredContentHelper';
import Analytics from 'helpers/analytics/Analytics';
import ArticleCard from '../articleCard/ArticleCard';
import dayjs from 'dayjs';
import { sanitizeRelativeUrl } from '../../../helpers/url';

const propTypes = {
    articles: PropTypes.array
};

const ArticleList = ({ articles }) => {
    const [sortOrder, setSortOrder] = useState('Newest');

    const articleList = useMemo(() => {
        const now = dayjs();
        const direction = sortOrder === 'Oldest' ? 1 : -1;
        return articles
            .filter((article) => now.isAfter(article.created_date) && !article?.hidden)
            .sort((a, b) => direction * (new Date(a.created_date) - new Date(b.created_date)));
    }, [articles, sortOrder]);

    // The Picker takes a sort function for its own options; the options are already in display order.
    const sortBy = () => {};

    const onClick = (e, newUrl, title) => {
        e.persist();
        window.open(sanitizeRelativeUrl(newUrl), '_self');

        Analytics.event({
            event: 'dap_event',
            category: 'Featured Content',
            action: 'Card Clicked',
            label: `${title}`
        });
    };

    return (
        <section className="list-of-articles__section">
            <div className="grid-content">
                <FlexGridRow className="list-of-articles__sort">
                    <FlexGridCol width={12} className="article-sort">
                        <div className="article-sort-label">Sort By: </div>
                        <Picker
                            className="article-sort-list"
                            sortFn={sortBy}
                            options={[{
                                name: 'Newest',
                                value: '0',
                                onClick: () => {
                                    setSortOrder('Newest');
                                }
                            },
                            {
                                name: 'Oldest',
                                value: 1,
                                onClick: () => {
                                    setSortOrder('Oldest');
                                }
                            }]}
                            dropdownDirection="right"
                            backgroundColor="#ffffff"
                            selectedOption={sortOrder} />
                    </FlexGridCol>
                </FlexGridRow>
                <FlexGridRow hasGutter gutterSize="lg">
                    {articleList.map((article) => {
                        const newUrl = `/featured-content/${transformString(article.taxonomy)}/${transformString(article.title)}`;
                        return (
                            <FlexGridCol
                                desktopxl={4}
                                desktop={4}
                                tablet={6}
                                mobile={12}
                                className="list-of-articles__article"
                                key={article.title}>
                                <ArticleCard
                                    onKeyUp={(e) => {
                                        e.persist();
                                        if (
                                            e.key === 'Enter' &&
                                            (
                                                e.target.className !== 'usa-dt-picker__button' &&
                                                !e.target.className.includes('text')
                                            )
                                        ) {
                                            window.open(newUrl, '_self');
                                        }
                                    }}
                                    tabIndex="0"
                                    taxonomy={article.taxonomy}
                                    title={article.title}
                                    description={article.description}
                                    thumbnailUrl={getThumbnailPath(article)}
                                    fill={getPrimaryFill(article)}
                                    publishedAt={article.publishedAt}
                                    onClick={(e) => onClick(e, newUrl, article.title)} />
                            </FlexGridCol>
                        );
                    })}
                </FlexGridRow>
            </div>
        </section>
    );
};

ArticleList.propTypes = propTypes;
export default ArticleList;
