/**
 * @jest-environment jsdom
 *
 * WordOfTheDay-test.jsx
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

import WordOfTheDay from 'components/homepage/WordOfTheDay/WordOfTheDay';
import useRequestGlossaryTerms from 'hooks/useRequestGlossaryTerms';
import Analytics from 'helpers/analytics/Analytics';
import { showSlideout } from 'helpers/slideoutHelper';

jest.mock('hooks/useRequestGlossaryTerms', () => ({
    __esModule: true,
    default: jest.fn()
}));

jest.mock('helpers/analytics/Analytics', () => ({
    __esModule: true,
    default: { event: jest.fn() }
}));

jest.mock('helpers/slideoutHelper', () => ({
    __esModule: true,
    showSlideout: jest.fn()
}));

jest.mock('components/sharedComponents/Loading', () => ({
    __esModule: true,
    LoadingWrapper: () => <div data-testid="loading" />
}));

jest.mock('@fortawesome/react-fontawesome', () => ({
    __esModule: true,
    FontAwesomeIcon: () => <i data-testid="icon" />
}));

// the word of the day is chosen by UTC date: Feb 4 -> 'Appropriation'
const setDate = (year, month, day) => jest.useFakeTimers({ now: new Date(Date.UTC(year, month, day, 12)) });

const glossary = [
    { term: 'Appropriation', slug: 'appropriation', plain: 'Money Congress sets aside.' },
    { term: 'Account Breakdown by Award (File C)', slug: 'file-c', plain: 'Award level account data.' },
    { term: 'Procurement Instrument Identifier (PIID)', slug: 'piid', plain: 'A contract identifier.' },
    { term: 'NAICS', slug: 'naics', plain: 'Industry classification.' }
];

const mockHook = (overrides = {}) => useRequestGlossaryTerms.mockReturnValue({
    data: glossary,
    isSuccess: true,
    isLoading: false,
    error: null,
    ...overrides
});

beforeEach(() => {
    jest.clearAllMocks();
    setDate(2026, 1, 4);
    mockHook();
});

afterEach(() => {
    jest.useRealTimers();
});

describe('WordOfTheDay', () => {
    it('always renders the section heading', () => {
        render(<WordOfTheDay />);
        expect(screen.getByText('Word of the Day')).toBeInTheDocument();
    });

    it('shows the loading state while the glossary is loading', () => {
        mockHook({ data: [], isSuccess: false, isLoading: true });
        render(<WordOfTheDay />);

        expect(screen.getByTestId('loading')).toBeInTheDocument();
        expect(screen.queryByText('Read More')).not.toBeInTheDocument();
        expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
    });

    it('shows the error message when the request fails', () => {
        mockHook({ data: [], isSuccess: false, error: new Error('request failed') });
        render(<WordOfTheDay />);

        expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        expect(screen.queryByText('Read More')).not.toBeInTheDocument();
    });

    it("shows the term and definition for today's word", () => {
        render(<WordOfTheDay />);

        expect(screen.getByText('Appropriation')).toBeInTheDocument();
        expect(screen.getByText('Money Congress sets aside.')).toBeInTheDocument();
        expect(screen.getByText('Read More')).toBeInTheDocument();
        expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
    });

    it('shows the error message when the glossary has no entry for today\'s word', () => {
        mockHook({ data: [{ term: 'Something Else', slug: 'else', plain: 'nope' }] });
        render(<WordOfTheDay />);

        expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        expect(screen.queryByText('Appropriation')).not.toBeInTheDocument();
    });

    it('shows the error message when the glossary is empty', () => {
        mockHook({ data: [] });
        render(<WordOfTheDay />);

        expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });

    it('matches the glossary term ignoring case and surrounding whitespace', () => {
        mockHook({ data: [{ term: '  APPROPRIATION ', slug: 'appropriation', plain: 'Matched anyway.' }] });
        render(<WordOfTheDay />);

        expect(screen.getByText('Matched anyway.')).toBeInTheDocument();
    });

    describe('shortened headlines', () => {
        it('shortens "Account Breakdown by Award (File C)" to "File C"', () => {
            setDate(2026, 1, 1);
            render(<WordOfTheDay />);

            expect(screen.getByText('File C')).toBeInTheDocument();
            expect(screen.queryByText('Account Breakdown by Award (File C)')).not.toBeInTheDocument();
            expect(screen.getByText('Award level account data.')).toBeInTheDocument();
        });

        it('shortens "Procurement Instrument Identifier (PIID)" to "PIID"', () => {
            // January starts at index 31, so Jan 12 -> index 43
            setDate(2026, 0, 12);
            render(<WordOfTheDay />);

            expect(screen.getByText('PIID')).toBeInTheDocument();
            expect(screen.getByText('A contract identifier.')).toBeInTheDocument();
        });
    });

    describe('term selection by date', () => {
        it('wraps back to the day of the month when the index runs past the end of the list', () => {
            // January starts at index 31, so Jan 30 -> index 61, past the last index (60); wraps to index 30 -> 'NAICS'
            setDate(2026, 0, 30);
            render(<WordOfTheDay />);

            expect(screen.getByText('NAICS')).toBeInTheDocument();
        });

        it('does not wrap on the last valid index', () => {
            // Dec 29 -> index 60 -> 'URI'
            setDate(2026, 11, 29);
            mockHook({ data: [{ term: 'URI', slug: 'uri', plain: 'A uniform resource identifier.' }] });
            render(<WordOfTheDay />);

            expect(screen.getByText('URI')).toBeInTheDocument();
        });

        it('uses the UTC date rather than the local date', () => {
            // 2026-02-05T01:00Z is still Feb 4 in US time zones, but the UTC day is Feb 5 -> index 5
            jest.setSystemTime(new Date(Date.UTC(2026, 1, 5, 1)));
            mockHook({ data: [{ term: 'Assistance Listings (CFDA Program)', slug: 'cfda', plain: 'Listings.' }] });
            render(<WordOfTheDay />);

            expect(screen.getByText('Assistance Listings (CFDA Program)')).toBeInTheDocument();
        });
    });

    describe('Read More', () => {
        it('logs an analytics event and opens the glossary slideout for the term', () => {
            render(<WordOfTheDay />);
            fireEvent.click(screen.getByText('Read More'));

            expect(Analytics.event).toHaveBeenCalledWith({
                event: 'homepage-word-of-the-day',
                category: 'Homepage',
                action: 'Link',
                label: 'word of the day'
            });
            expect(showSlideout).toHaveBeenCalledWith('glossary', { url: 'appropriation' });
        });
    });
});
