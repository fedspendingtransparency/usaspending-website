/**
 * ListOfVideos.jsx
 * Created by Brian Petway 12/05/22
 */

import React, { useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import { FlexGridRow, FlexGridCol, Picker } from 'data-transparency-ui';
import { showTrainingVideoModal } from 'redux/actions/modal/modalActions';
import VideoCard from '../videoCard/VideoCard';

const propTypes = { videos: PropTypes.array };

// a missing or invalid date would otherwise make the comparator return NaN
const toTime = (date) => Date.parse(date) || 0;
const toNumber = (n) => Number(n) || 0;

const SORTS = {
    Newest: (a, b) => toTime(b._publishedAt) - toTime(a._publishedAt),
    Oldest: (a, b) => toTime(a._publishedAt) - toTime(b._publishedAt),
    Shortest: (a, b) => toNumber(a.durationInSecs) - toNumber(b.durationInSecs),
    Longest: (a, b) => toNumber(b.durationInSecs) - toNumber(a.durationInSecs)
};

// Picker's default sort moves the selected option first, then orders alphabetically;
// keep the options in the order they're declared instead
const keepOptionOrder = () => 0;

const ListOfVideos = ({ videos = [] }) => {
    const dispatch = useDispatch();
    const [sortOrder, setSortOrder] = useState('Newest');

    const videoList = useMemo(
        () => [...videos].sort(SORTS[sortOrder]),
        [videos, sortOrder]
    );

    const options = Object.keys(SORTS).map((name, i) => ({
        name,
        value: i,
        onClick: () => setSortOrder(name)
    }));

    return (
        <section className="list-of-videos__section">
            <div className="grid-content">
                <FlexGridRow className="list-of-videos__sort">
                    <FlexGridCol width={12} className="video-sort">
                        <div className="video-sort-label">Sort By: </div>
                        <Picker
                            className="video-sort-list"
                            sortFn={keepOptionOrder}
                            options={options}
                            dropdownDirection="right"
                            backgroundColor="#ffffff"
                            selectedOption={sortOrder} />
                    </FlexGridCol>
                </FlexGridRow>
                <FlexGridRow hasGutter gutterSize="lg">
                    {videoList.map((video) => (
                        <FlexGridCol
                            key={video.id}
                            desktopxl={4}
                            desktop={6}
                            tablet={12}
                            mobile={12}
                            className="list-of-videos__video">
                            <VideoCard
                                onKeyUp={(e) => {
                                    e.persist();
                                    if (e.key === 'Enter' && (e.target.className !== 'usa-dt-picker__button' && !e.target.className.includes('text'))) {
                                        dispatch(showTrainingVideoModal({
                                            url: video.thumbnails.maxres.url, modalType: 'training-videos', title: video.title, description: video.description, publishedAt: video.publishedAt, duration: video.duration, id: video.id
                                        }));
                                    }
                                }}
                                tabIndex="0"
                                key={video.id}
                                thumbnailUrl={video.thumbnails.maxres.url}
                                id={video.id}
                                title={video.title}
                                duration={video.duration}
                                publishedAt={video.publishedAt}
                                url={video.url}
                                description={video.description}
                                onClick={(e) => {
                                    e.persist();
                                    dispatch(showTrainingVideoModal({
                                        url: video.thumbnails.maxres.url, modalType: 'training-videos', title: video.title, description: video.description, publishedAt: video.publishedAt, duration: video.duration, id: video.id
                                    }));
                                }} />
                        </FlexGridCol>
                    ))}
                </FlexGridRow>
            </div>
        </section>
    );
};

ListOfVideos.propTypes = propTypes;
export default ListOfVideos;
