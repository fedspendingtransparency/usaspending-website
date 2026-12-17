/**
 * ArticleList.jsx
 * Created by Andrea Blackwell 9/15/25
 */

import React, { useState, useEffect, useRef } from 'react';
import PropTypes from "prop-types";
import { FlexGridRow, FlexGridCol, Picker } from "data-transparency-ui";
import { transformString, getPrimaryFill, getThumbnailPath } from '../../../helpers/featuredContent/featuredContentHelper';
import Analytics from "../../../helpers/analytics/Analytics";
import ArticleCard from '../articleCard/ArticleCard';
import dayjs from 'dayjs';
import { sanitizeRelativeUrl } from '../../../helpers/url';

const propTypes = {
    articles: PropTypes.array
};

const ArticleList = ({ articles }) => {
    const now = dayjs();
    const [sortOrder, setSortOrder] = useState();
    const [articleList, setArticleList] = useState(articles.filter((article) => !article?.hidden));
    const originalArticleList = articles.filter((article) => now.isAfter(article.created_date) && !article?.hidden);
    const prevSortRef = useRef();

    useEffect(() => {
        setSortOrder("Newest");
    }, []);

    useEffect(() => {
        const tmpArticles = [...originalArticleList];
        if (prevSortRef.current === sortOrder) {
            return;
        }

        prevSortRef.current = sortOrder;
        if (sortOrder === "Newest") {
            tmpArticles.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
        }

        if (sortOrder === "Oldest") {
            tmpArticles.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
        }

        setArticleList(tmpArticles);
    }, [originalArticleList, sortOrder]);

    const sortBy = () => {
        const tmpArticles = [...originalArticleList];
        tmpArticles.sort((a, b) => b.value > a.value);
    };

    const onClick = (e, newUrl, title) => {
        e.persist();
        window.open(sanitizeRelativeUrl(newUrl), "_self");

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
                                    setSortOrder("Newest");
                                }
                            },
                            {
                                name: 'Oldest',
                                value: 1,
                                onClick: () => {
                                    setSortOrder("Oldest");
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
                                            window.open(newUrl, "_self");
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
