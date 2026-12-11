/**
 * KeywordContainer.jsx
 * Created by Lizzie Salita 1/4/18
 */

import React, { useEffect, useState, useRef } from 'react';
import { useMatch, useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { isCancel } from 'axios';

import Analytics from '../../helpers/analytics/Analytics';

import {
    setDownloadExpectedUrl,
    setDownloadExpectedFile,
    setDownloadPending
} from '../../redux/actions/bulkDownload/bulkDownloadActions';
import * as BulkDownloadHelper from '../../helpers/bulkDownloadHelper';
import * as KeywordHelper from '../../helpers/keywordHelper';

import KeywordPage from '../../components/keyword/KeywordPage';

import 'pages/keyword/keywordPage.scss';

const KeywordContainer = () => {
    const [keyword, setKeyword] = useState('');
    const [summary, setSummary] = useState(null);
    const [summaryInFlight, setSummaryInFlight] = useState(false);
    const [downloadAvailable, setDownloadAvailable] = useState(false);

    const history = useNavigate();
    const dispatch = useDispatch();
    const match = useMatch(`/keyword_search/:keyword`);
    const keywordUrl = match?.params.keyword;

    const summaryRef = useRef(null);
    const downloadRef = useRef(null);

    const downloadObject = useSelector((state) => state.bulkDownload.download);

    const handleUrl = (urlKeyword) => {
        if (urlKeyword) {
            // Convert the url to a keyword
            setKeyword(decodeURIComponent(urlKeyword));
            // Update the keyword only if it has more than two characters
            if (keyword.length > 2) {
                setKeyword(keyword);
            }
        }
        else if (keyword) {
            // The keyword param was removed from the url, reset the keyword
            setKeyword('');
        }
    };

    const updateKeyword = (keywordParam) => {
        // Convert the keyword to a url slug
        const slug = encodeURIComponent(keywordParam);
        setKeyword(keywordParam);

        // update the url
        history(`/keyword_search/${slug}`, { replace: true });

        Analytics.event({
            event: 'keyword',
            category: 'Keyword Search - Keyword',
            action: keywordParam
        });
    };

    const requestDownload = (params) => {
        if (downloadRef.current) {
            downloadRef.current.cancel();
        }

        downloadRef.current = BulkDownloadHelper.requestAwardsDownload(params);

        downloadRef.current.promise
            .then((res) => {
                dispatch(setDownloadExpectedUrl(res.data.file_url));
                dispatch(setDownloadExpectedFile(res.data.file_name));
                dispatch(setDownloadPending(true));
            })
            .catch((err) => {
                if (!isCancel(err)) {
                    // something went wrong
                    console.log(err);

                    if (err.response) {
                        console.log(err.response.data.message);
                    }
                    else {
                        console.log(err.message);
                    }
                }
            });
    };

    const startDownload = () => {
        const params = {
            award_levels: ['prime_awards'],
            filters: {
                keyword
            }
        };

        requestDownload(params);
    };

    const fetchSummary = () => {
        if (summaryRef.current) {
            summaryRef.current.cancel();
        }

        setSummaryInFlight(true);

        const params = {
            filters: {
                keyword
            }
        };

        summaryRef.current = KeywordHelper.fetchSummary(params);

        summaryRef.current.promise
            .then((res) => {
                const results = res.data.results;
                const recordLimit = 500000;
                setDownloadAvailable(results.prime_awards_count < recordLimit);
                setSummaryInFlight(false);
                setSummary({
                    primeCount: results.prime_awards_count,
                    primeAmount: results.prime_awards_obligation_amount
                });
            })
            .catch((err) => {
                if (!isCancel(err)) {
                    setSummaryInFlight(false);
                    console.log(err);
                    summaryRef.current.cancel();
                }
            });
    };

    useEffect(() => {
        handleUrl(keywordUrl);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keywordUrl]);

    return (
        <KeywordPage
            updateKeyword={updateKeyword}
            keyword={keyword}
            summary={summary}
            summaryInFlight={summaryInFlight}
            fetchSummary={fetchSummary}
            download={downloadObject}
            downloadAvailable={downloadAvailable}
            startDownload={startDownload} />
    );
};

export default KeywordContainer;
