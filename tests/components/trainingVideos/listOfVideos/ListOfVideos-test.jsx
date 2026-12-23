/**
 * @jest-environment jsdom
 *
 * ListOfVideos-test.jsx
 */

import React from 'react';
import { render, screen, fireEvent } from '@test-utils';
import ListOfVideos from 'components/trainingVideos/listOfVideos/ListOfVideos';
import { showTrainingVideoModal } from 'redux/actions/modal/modalActions';

jest.mock('redux/actions/modal/modalActions', () => ({
    showTrainingVideoModal: jest.fn((payload) => ({ type: 'SHOW_TRAINING_VIDEO_MODAL', payload }))
}));

// isolate the list from the card's own rendering (share icon, thumbnails, etc.)
jest.mock('components/trainingVideos/videoCard/VideoCard', () => function MockVideoCard({
    // eslint-disable-next-line react/prop-types
    title, onClick, onKeyUp
}) {
    return (
        <div data-testid="video-card">
            <button type="button" onClick={onClick} onKeyUp={onKeyUp}>{title}</button>
        </div>
    );
});

const makeVideo = (id, publishedAt, durationInSecs) => ({
    id,
    title: `Video ${id}`,
    description: `Description ${id}`,
    publishedAt: `formatted ${id}`,
    duration: `${durationInSecs}s`,
    durationInSecs,
    _publishedAt: publishedAt,
    url: `https://example.com/${id}`,
    thumbnails: { maxres: { url: `https://example.com/${id}.jpg` } }
});

// deliberately not in order by date or duration
const videos = [
    makeVideo('b', '2023-02-01T00:00:00Z', 300),
    makeVideo('c', '2023-03-01T00:00:00Z', 100),
    makeVideo('a', '2023-01-01T00:00:00Z', 200)
];

const renderedTitles = () => screen.getAllByTestId('video-card').map((card) => card.textContent);

const chooseSort = (name) => {
    fireEvent.click(screen.getByRole('button', { name: 'Dropdown Toggle Button' }));
    fireEvent.click(screen.getByRole('button', { name }));
};

describe('ListOfVideos', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('renders every video', () => {
        render(<ListOfVideos videos={videos} />);
        expect(renderedTitles()).toHaveLength(3);
    });

    it('sorts newest first on the initial render', () => {
        render(<ListOfVideos videos={videos} />);
        expect(renderedTitles()).toEqual(['Video c', 'Video b', 'Video a']);
    });

    it.each([
        ['Oldest', ['Video a', 'Video b', 'Video c']],
        ['Shortest', ['Video c', 'Video a', 'Video b']],
        ['Longest', ['Video b', 'Video a', 'Video c']],
        ['Newest', ['Video c', 'Video b', 'Video a']]
    ])('sorts by %s', (name, expected) => {
        render(<ListOfVideos videos={videos} />);
        // start from a different order so selecting 'Newest' is a real change
        if (name === 'Newest') chooseSort('Oldest');
        chooseSort(name);
        expect(renderedTitles()).toEqual(expected);
    });

    it('lists the sort options in their declared order', () => {
        render(<ListOfVideos videos={videos} />);
        const names = screen.getAllByRole('button')
            .filter((button) => button.className.includes('usa-dt-picker__item'))
            .map((button) => button.textContent);
        expect(names).toEqual(['Newest', 'Oldest', 'Shortest', 'Longest']);
    });

    it('keeps the sort options in the same order after selecting one', () => {
        render(<ListOfVideos videos={videos} />);
        chooseSort('Longest');
        const names = screen.getAllByRole('button')
            .filter((button) => button.className.includes('usa-dt-picker__item'))
            .map((button) => button.textContent);
        expect(names).toEqual(['Newest', 'Oldest', 'Shortest', 'Longest']);
    });

    it('renders nothing in the list when videos is not provided', () => {
        render(<ListOfVideos />);
        expect(screen.queryAllByTestId('video-card')).toHaveLength(0);
    });

    it('keeps videos with a missing date from scrambling the order of the rest', () => {
        const withMissingDate = [
            makeVideo('b', '2023-02-01T00:00:00Z', 300),
            makeVideo('x', '', 100),
            makeVideo('c', '2023-03-01T00:00:00Z', 100),
            makeVideo('a', '2023-01-01T00:00:00Z', 200)
        ];
        render(<ListOfVideos videos={withMissingDate} />);
        // missing dates sort as the oldest
        expect(renderedTitles()).toEqual(['Video c', 'Video b', 'Video a', 'Video x']);
        chooseSort('Oldest');
        expect(renderedTitles()).toEqual(['Video x', 'Video a', 'Video b', 'Video c']);
    });

    it('does not mutate the videos prop when sorting', () => {
        const original = [...videos];
        render(<ListOfVideos videos={videos} />);
        chooseSort('Oldest');
        expect(videos).toEqual(original);
    });

    it('updates the list when the videos prop changes', () => {
        const { rerender } = render(<ListOfVideos videos={videos} />);
        rerender(<ListOfVideos videos={[...videos, makeVideo('d', '2024-01-01T00:00:00Z', 50)]} />);
        expect(renderedTitles()).toEqual(['Video d', 'Video c', 'Video b', 'Video a']);
    });

    it('opens the training video modal when a card is clicked', () => {
        render(<ListOfVideos videos={videos} />);
        fireEvent.click(screen.getByText('Video b'));
        expect(showTrainingVideoModal).toHaveBeenCalledWith({
            url: 'https://example.com/b.jpg',
            modalType: 'training-videos',
            title: 'Video b',
            description: 'Description b',
            publishedAt: 'formatted b',
            duration: '300s',
            id: 'b'
        });
    });

    it('opens the training video modal when Enter is pressed on a card', () => {
        render(<ListOfVideos videos={videos} />);
        fireEvent.keyUp(screen.getByText('Video a'), { key: 'Enter' });
        expect(showTrainingVideoModal).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    });

    it('ignores other keys on a card', () => {
        render(<ListOfVideos videos={videos} />);
        fireEvent.keyUp(screen.getByText('Video a'), { key: 'Tab' });
        expect(showTrainingVideoModal).not.toHaveBeenCalled();
    });
});
