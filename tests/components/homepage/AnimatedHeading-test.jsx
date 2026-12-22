/**
 * @jest-environment jsdom
 *
 * AnimatedHeading-test.jsx
 */

import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';

import AnimatedHeading from 'components/homepage/Hero/AnimatedHeading';

const pairs = {
    Explore: 'by industry',
    Search: 'by agency',
    Track: 'over time',
    Download: 'to communities',
    Analyze: 'by recipient'
};

const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const introSpans = () => qa('.phrase__intro__item span');
const endSpans = () => qa('.phrase__end__item span');

// the word at each position of the intro (verbs) and end (phrases) lists, in render order
const introWords = () => introSpans().map((span) => span.textContent.replace(/\u00a0/g, ''));
const endWords = () => endSpans().map((span) => span.textContent);

// jsdom does no layout, so offsetTop is faked: the end part sits `offset` px below the static part
const mockOffsetTop = (offset) => {
    Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
        configurable: true,
        get() {
            return this.classList.contains('phrase__end') ? offset : 0;
        }
    });
};

const setHidden = (value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
};

afterEach(() => {
    delete HTMLElement.prototype.offsetTop;
    delete document.hidden;
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe('AnimatedHeading rendering', () => {
    it('renders the landing headline', () => {
        render(<AnimatedHeading paused={false} />);

        const landing = q('h1.landing-phrase');
        expect(landing).toHaveTextContent('The official source of government spending data');
        expect(landing).toHaveClass('landing-phrase--entrance-animation');
    });

    it('renders the static phrase', () => {
        render(<AnimatedHeading paused={false} />);

        expect(screen.getByText('government spending')).toBeInTheDocument();
    });

    it('renders each verb and each phrase exactly once', () => {
        render(<AnimatedHeading paused={false} />);

        expect(introWords().sort()).toEqual(Object.keys(pairs).sort());
        expect(endWords().sort()).toEqual(Object.values(pairs).sort());
    });

    it('keeps every verb aligned with its own phrase after shuffling', () => {
        render(<AnimatedHeading paused={false} />);

        const verbs = introWords();
        const phrases = endWords();
        expect(verbs).toHaveLength(5);
        verbs.forEach((verb, i) => {
            expect(phrases[i]).toBe(pairs[verb]);
        });
    });

    it('puts one word in the entrance slot and four in the rotating slot', () => {
        render(<AnimatedHeading paused={false} />);

        expect(qa('.phrase__intro__item .entrance__item span')).toHaveLength(1);
        expect(qa('.phrase__intro__item .rotating__items span')).toHaveLength(4);
        expect(qa('.phrase__end__item .entrance__item span')).toHaveLength(1);
        expect(qa('.phrase__end__item .rotating__items span')).toHaveLength(4);
    });

    it('shuffles the word order', () => {
        const random = jest.spyOn(Math, 'random');
        // always pick index 0, which reverses the list order deterministically
        random.mockReturnValue(0);
        render(<AnimatedHeading paused={false} />);
        const forced = introWords();

        random.mockReturnValue(0.999);
        document.body.innerHTML = '';
        render(<AnimatedHeading paused={false} />);
        const other = introWords();

        expect(forced).not.toEqual(other);
    });

    it('hides the rotating phrase until the landing animation ends', () => {
        render(<AnimatedHeading paused={false} />);

        expect(q('.phrase').style.visibility).toBe('hidden');
    });
});

describe('AnimatedHeading paused prop', () => {
    it('runs every animation when not paused', () => {
        render(<AnimatedHeading paused={false} />);

        [...introSpans(), ...endSpans()].forEach((span) => {
            expect(span.style.animationPlayState).toBe('running');
        });
        expect(q('.landing-phrase').style.animationPlayState).toBe('running');
    });

    it('pauses every animation when paused', () => {
        render(<AnimatedHeading paused />);

        [...introSpans(), ...endSpans()].forEach((span) => {
            expect(span.style.animationPlayState).toBe('paused');
        });
        ['.phrase__intro__item', '.phrase__static__item', '.phrase__end__item', '.landing-phrase'].forEach((selector) => {
            expect(q(selector).style.animationPlayState).toBe('paused');
        });
    });

    it('toggles when the prop changes', () => {
        const { rerender } = render(<AnimatedHeading paused={false} />);

        rerender(<AnimatedHeading paused />);
        expect(q('.landing-phrase').style.animationPlayState).toBe('paused');
        expect(endSpans()[0].style.animationPlayState).toBe('paused');

        rerender(<AnimatedHeading paused={false} />);
        expect(q('.landing-phrase').style.animationPlayState).toBe('running');
        expect(endSpans()[0].style.animationPlayState).toBe('running');
    });
});

describe('AnimatedHeading word wrap centering', () => {
    it('does not offset the phrases when the text stays on one line', () => {
        mockOffsetTop(0);
        render(<AnimatedHeading paused={false} />);

        endSpans().forEach((span) => {
            expect(span.style.left).toBe('0px');
        });
    });

    it('offsets the phrases when the end part wraps onto a second line', () => {
        mockOffsetTop(50);
        render(<AnimatedHeading paused={false} />);

        const lefts = endSpans().map((span) => span.style.left);
        // every phrase gets 75px except "to communities", which gets 0
        expect(lefts.filter((left) => left === '75px')).toHaveLength(4);
        expect(lefts.filter((left) => left === '0px')).toHaveLength(1);
        expect(endSpans().find((span) => span.textContent === 'to communities').style.left).toBe('0px');
    });

    it('does not treat a small offset as a wrap', () => {
        mockOffsetTop(10);
        render(<AnimatedHeading paused={false} />);

        endSpans().forEach((span) => {
            expect(span.style.left).toBe('0px');
        });
    });

    it('re-measures when the window is resized', () => {
        mockOffsetTop(0);
        render(<AnimatedHeading paused={false} />);
        expect(endSpans().every((span) => span.style.left === '0px')).toBe(true);

        mockOffsetTop(50);
        act(() => {
            window.dispatchEvent(new Event('resize'));
        });

        expect(endSpans().some((span) => span.style.left === '75px')).toBe(true);
    });

    it('stops listening for resize events on unmount', () => {
        const remove = jest.spyOn(window, 'removeEventListener');
        const { unmount } = render(<AnimatedHeading paused={false} />);

        unmount();

        expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
    });
});

describe('AnimatedHeading animation sequence', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    it('starts the phrase entrance when the landing phrase animation ends', () => {
        render(<AnimatedHeading paused={false} />);

        fireEvent.animationEnd(q('.landing-phrase'));

        expect(q('.landing-phrase').style.visibility).toBe('hidden');
        expect(q('.phrase__intro__item')).toHaveClass('phrase--entrance-animation');
        expect(q('.phrase__static__item')).toHaveClass('phrase--entrance-animation');
        expect(q('.phrase__end__item')).toHaveClass('phrase--entrance-animation');
    });

    it('starts the main rotation when the phrase entrance ends', () => {
        render(<AnimatedHeading paused={false} />);
        fireEvent.animationEnd(q('.landing-phrase'));

        fireEvent.animationEnd(q('.phrase__end__item'));

        // the phrase node is cloned to restart its CSS animations, so query it again
        expect(q('.phrase').style.visibility).toBe('visible');
        expect(q('.phrase__intro__item .entrance__item')).toHaveClass('phrase__intro__item--entrance');
        expect(q('.phrase__intro__item .rotating__items')).toHaveClass('phrase__intro__item--rotation');
        expect(q('.phrase__end__item .entrance__item')).toHaveClass('phrase__end__item--entrance');
        expect(q('.phrase__end__item .rotating__items')).toHaveClass('phrase__end__item--rotation');
    });

    it('keeps verbs and phrases aligned after reshuffling for the next cycle', () => {
        render(<AnimatedHeading paused={false} />);
        fireEvent.animationEnd(q('.landing-phrase'));
        fireEvent.animationEnd(q('.phrase__end__item'));

        const verbs = introWords();
        const phrases = endWords();
        expect(verbs).toHaveLength(5);
        verbs.forEach((verb, i) => {
            expect(phrases[i]).toBe(pairs[verb]);
        });
    });

    it('plays the exit animation and then restarts from the landing phrase', () => {
        render(<AnimatedHeading paused={false} />);
        fireEvent.animationEnd(q('.landing-phrase'));
        fireEvent.animationEnd(q('.phrase__end__item'));

        // the last rotating phrase starting means the cycle is about to finish
        fireEvent.animationStart(q('.phrase__end__item .rotating__items').lastElementChild);
        expect(q('.phrase__intro__item')).not.toHaveClass('phrase--exit-animation');

        act(() => {
            jest.advanceTimersByTime(2100);
        });
        expect(q('.phrase__intro__item')).toHaveClass('phrase--exit-animation');
        expect(q('.phrase__static__item')).toHaveClass('phrase--exit-animation');
        expect(q('.phrase__end__item')).toHaveClass('phrase--exit-animation');

        fireEvent.animationEnd(q('.phrase__end__item'));
        expect(q('.phrase').style.visibility).toBe('hidden');
        expect(q('.landing-phrase')).toHaveClass('landing-phrase--exit-animation');
        expect(q('.landing-phrase')).not.toHaveClass('landing-phrase--entrance-animation');
        expect(q('.landing-phrase').style.visibility).toBe('visible');

        act(() => {
            jest.advanceTimersByTime(1000);
        });
        // the phrase animation classes are cleared for the next cycle
        expect(q('.phrase__intro__item')).not.toHaveClass('phrase--exit-animation');
        expect(q('.phrase__intro__item')).not.toHaveClass('phrase--entrance-animation');
        expect(q('.phrase__intro__item .rotating__items')).not.toHaveClass('phrase__intro__item--rotation');
        expect(q('.phrase__end__item .rotating__items')).not.toHaveClass('phrase__end__item--rotation');
        expect(q('.phrase').style.visibility).toBe('hidden');
    });

    it('runs the whole sequence again after a cycle completes', () => {
        render(<AnimatedHeading paused={false} />);
        fireEvent.animationEnd(q('.landing-phrase'));
        fireEvent.animationEnd(q('.phrase__end__item'));
        fireEvent.animationStart(q('.phrase__end__item .rotating__items').lastElementChild);
        act(() => {
            jest.advanceTimersByTime(2100);
        });
        fireEvent.animationEnd(q('.phrase__end__item'));
        act(() => {
            jest.advanceTimersByTime(1000);
        });

        // second pass: the landing phrase ending brings the phrase back in
        fireEvent.animationEnd(q('.landing-phrase'));
        expect(q('.phrase__intro__item')).toHaveClass('phrase--entrance-animation');
        fireEvent.animationEnd(q('.phrase__end__item'));
        expect(q('.phrase').style.visibility).toBe('visible');
        expect(q('.phrase__end__item .rotating__items')).toHaveClass('phrase__end__item--rotation');
    });
});

describe('AnimatedHeading page visibility', () => {
    it('pauses every animation when the page is hidden', () => {
        render(<AnimatedHeading paused={false} />);

        setHidden(true);
        act(() => {
            document.dispatchEvent(new Event('visibilitychange'));
        });

        [...introSpans(), ...endSpans()].forEach((span) => {
            expect(span.style.animationPlayState).toBe('paused');
        });
        expect(q('.landing-phrase').style.animationPlayState).toBe('paused');
    });

    it('restarts the landing and phrase animations when the page is shown again', () => {
        render(<AnimatedHeading paused={false} />);
        fireEvent.animationEnd(q('.landing-phrase'));
        expect(q('.phrase__intro__item')).toHaveClass('phrase--entrance-animation');

        setHidden(false);
        act(() => {
            document.dispatchEvent(new Event('visibilitychange'));
        });

        expect(q('.landing-phrase')).toHaveClass('landing-phrase--exit-animation');
        expect(q('.landing-phrase').style.visibility).toBe('visible');
        expect(q('.phrase__intro__item')).not.toHaveClass('phrase--entrance-animation');
    });

    it('stops listening for visibility changes on unmount', () => {
        const remove = jest.spyOn(document, 'removeEventListener');
        const { unmount } = render(<AnimatedHeading paused={false} />);

        unmount();

        expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    });
});
