/**
 * @jest-environment jsdom
 *
 * FeaturedContentArticle-test.jsx
 */
/* eslint-disable react/prop-types, react/display-name -- small mock components */

import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Routes, Route, useNavigate, useLocation } from 'react-router';
import { render, screen, fireEvent, act } from '@testing-library/react';
import FeaturedContentArticle from '../../../src/js/components/featuredContent/FeaturedContentArticle';
import { transformString } from '../../../src/js/helpers/featuredContent/featuredContentHelper';

// what the page handed to PageWrapper on its latest render
const mockPageProps = { current: null };
// how many times each fake article body has been mounted
const mockMounts = { alpha: 0, beta: 0 };

jest.mock('data-transparency-ui', () => ({
    FlexGridRow: ({ children }) => <div>{children}</div>,
    FlexGridCol: ({ children }) => <div>{children}</div>,
    ErrorMessage: () => <div data-testid="not-found-error">ERROR-MESSAGE</div>
}));
jest.mock('components/sharedComponents/PageWrapper', () => (props) => {
    mockPageProps.current = props;
    return <div data-testid="page">{props.children}</div>;
});
jest.mock('components/sharedComponents/GlossaryLink', () => () => null);
jest.mock('components/featuredContent/FeaturedContentArticleSidebar', () => () => null);
jest.mock('components/featuredContent/FeaturedContentHeader', () => () => null);
jest.mock('helpers/featuredContent/featuredContentHelper', () => ({
    ...jest.requireActual('helpers/featuredContent/featuredContentHelper'),
    getPrimaryFill: () => '#123456'
}));

jest.mock('../../../src/config/featuredContent/featuredContentMetadata', () => ({
    __esModule: true,
    default: [
        {
            title: 'Alpha Story', taxonomy: 'Tax', slug: 'alpha-story', created_date: '2020-01-01', sections: ['Intro Part', 'Second Part']
        },
        {
            title: 'Beta Story', taxonomy: 'Tax', slug: 'beta-story', created_date: '2020-02-01', isInfographicTemplate: true
        },
        {
            title: 'Secret Story', taxonomy: 'Tax', slug: 'secret-story', created_date: '2020-03-01', hidden: true
        },
        {
            title: 'Gamma Story', taxonomy: 'Tax', slug: 'gamma-story', created_date: '2020-04-01'
        }
    ]
}));

// the real articles are .mdx files, which Jest cannot parse; stand-in bodies that count their mounts
jest.mock('../../../src/content/featuredContent/alpha-story.mdx', () => ({
    __esModule: true,
    default: function AlphaBody() {
        require('react').useEffect(() => {
            mockMounts.alpha += 1;
        }, []);
        return <div data-testid="body-alpha">alpha body</div>;
    }
}), { virtual: true });
jest.mock('../../../src/content/featuredContent/beta-story.mdx', () => ({
    __esModule: true,
    default: function BetaBody() {
        require('react').useEffect(() => {
            mockMounts.beta += 1;
        }, []);
        return <div data-testid="body-beta">beta body</div>;
    }
}), { virtual: true });

// an article whose content cannot be loaded (missing file, failed chunk): requiring it throws, so the import rejects
jest.mock('../../../src/content/featuredContent/gamma-story.mdx', () => {
    throw new Error('chunk failed to load');
}, { virtual: true });

// a hidden article still has its body loaded before the page redirects away from it
jest.mock('../../../src/content/featuredContent/secret-story.mdx', () => ({
    __esModule: true,
    default: () => null
}), { virtual: true });

const ALPHA = '/featured-content/tax/alpha-story';
const BETA = '/featured-content/tax/beta-story';
const SECRET = '/featured-content/tax/secret-story';
const MISSING = '/featured-content/tax/does-not-exist';
const GAMMA = '/featured-content/tax/gamma-story';

const Controls = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    return (
        <>
            <span data-testid="pathname">{pathname}</span>
            <button type="button" onClick={() => navigate(ALPHA)}>go-alpha</button>
            <button type="button" onClick={() => navigate(BETA)}>go-beta</button>
            <button type="button" onClick={() => navigate(GAMMA)}>go-gamma</button>
            <button type="button" onClick={() => navigate(MISSING)}>go-missing</button>
        </>
    );
};

const Harness = ({ start }) => (
    <MemoryRouter initialEntries={[start]}>
        <Routes>
            <Route path="*" element={<><FeaturedContentArticle /><Controls /></>} />
        </Routes>
    </MemoryRouter>
);

const go = async (name) => {
    await act(async () => {
        fireEvent.click(screen.getByText(name));
    });
};

// render inside an async act so the article's content import has resolved before the first assertion
const renderAt = async (start) => {
    await act(async () => {
        render(<Harness start={start} />);
    });
};

describe('FeaturedContentArticle', () => {
    beforeEach(() => {
        mockPageProps.current = null;
        mockMounts.alpha = 0;
        mockMounts.beta = 0;
    });

    describe('first render', () => {
        it('is already the article, not the not-found error (no flash while effects run)', () => {
            const html = renderToString(<Harness start={ALPHA} />);
            expect(html).toContain('Alpha Story');
            expect(html).not.toContain('ERROR-MESSAGE');
        });

        it('is the not-found error for an article that does not exist', () => {
            const html = renderToString(<Harness start={MISSING} />);
            expect(html).toContain('ERROR-MESSAGE');
        });
    });

    describe('derived page state', () => {
        it('builds the in-page sections from the article', async () => {
            await renderAt(ALPHA);
            expect(mockPageProps.current.sections).toEqual([
                { section: transformString('Intro Part'), label: 'Intro Part' },
                { section: transformString('Second Part'), label: 'Second Part' }
            ]);
        });

        it('falls back to one empty section when the article has none, and to none when it is missing', async () => {
            await renderAt(BETA);
            expect(mockPageProps.current.sections).toEqual([{ section: '', label: '' }]);

            await go('go-missing');
            expect(mockPageProps.current.sections).toEqual([]);
        });

        it('only uses the article colour and header treatment for infographic articles', async () => {
            await renderAt(ALPHA);
            expect(mockPageProps.current.noHeader).toBe(true);
            expect(mockPageProps.current.backgroundColor).toBe('rgb(26, 68, 128)');

            await go('go-beta');
            expect(mockPageProps.current.noHeader).toBe(false);
            expect(mockPageProps.current.backgroundColor).toBe('#123456');
        });

        it('is not in an error state for a valid article once its content has loaded', async () => {
            await renderAt(ALPHA);
            expect(screen.queryByTestId('not-found-error')).not.toBeInTheDocument();
            expect(screen.getByTestId('body-alpha')).toBeInTheDocument();
        });
    });

    describe('navigating between articles', () => {
        it('shows the not-found error, and no leftover article, after moving to a URL that does not exist', async () => {
            await renderAt(ALPHA);
            expect(screen.getByText('Alpha Story')).toBeInTheDocument();

            await go('go-missing');
            expect(screen.getByTestId('not-found-error')).toBeInTheDocument();
            expect(screen.queryByText('Alpha Story')).not.toBeInTheDocument();
            expect(screen.queryByTestId('body-alpha')).not.toBeInTheDocument();
        });

        it('replaces one article body with the next, never showing a body for the wrong article', async () => {
            await renderAt(ALPHA);
            expect(screen.getByTestId('body-alpha')).toBeInTheDocument();

            await go('go-beta');
            expect(screen.getByTestId('body-beta')).toBeInTheDocument();
            expect(screen.queryByTestId('body-alpha')).not.toBeInTheDocument();
            expect(screen.getByText('Beta Story')).toBeInTheDocument();
        });

        it('sends a hidden article to /404', async () => {
            await renderAt(SECRET);
            expect(screen.getByTestId('pathname')).toHaveTextContent('/404');
        });
    });

    describe('when an article body cannot be loaded', () => {
        let errorSpy;

        beforeEach(() => {
            errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        });

        afterEach(() => {
            errorSpy.mockRestore();
        });

        it('shows an error message in the article, with its title, instead of a blank body', async () => {
            await renderAt(GAMMA);
            expect(screen.getByText('Gamma Story')).toBeInTheDocument();
            expect(screen.getByTestId('not-found-error')).toBeInTheDocument();
        });

        it('logs the error so the failure can be diagnosed', async () => {
            await renderAt(GAMMA);
            expect(errorSpy).toHaveBeenCalledWith(
                expect.stringContaining('gamma-story'),
                expect.objectContaining({ message: 'chunk failed to load' })
            );
        });

        it('does not stay in the failed state when moving to an article that loads', async () => {
            await renderAt(GAMMA);
            expect(screen.getByTestId('not-found-error')).toBeInTheDocument();

            await go('go-alpha');
            expect(screen.getByTestId('body-alpha')).toBeInTheDocument();
            expect(screen.queryByTestId('not-found-error')).not.toBeInTheDocument();
        });
    });

    describe('in-page section navigation', () => {
        let target;

        beforeEach(() => {
            window.scrollTo = jest.fn();
            target = document.createElement('div');
            target.id = 'featured-content-article-intro-part';
            document.body.appendChild(target);
        });

        afterEach(() => {
            target.remove();
        });

        it('starts with no active section', async () => {
            await renderAt(ALPHA);
            expect(mockPageProps.current.activeSection).toBeNull();
        });

        it('makes a section active and scrolls to it when it exists on the page', async () => {
            await renderAt(ALPHA);
            await act(async () => {
                mockPageProps.current.jumpToSection('intro-part');
            });
            expect(mockPageProps.current.activeSection).toBe('intro-part');
            expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 60, behavior: 'smooth' }));
        });

        it('clears the active section when moving to a different article', async () => {
            await renderAt(ALPHA);
            await act(async () => {
                mockPageProps.current.jumpToSection('intro-part');
            });
            expect(mockPageProps.current.activeSection).toBe('intro-part');

            await go('go-beta');
            expect(mockPageProps.current.activeSection).toBeNull();
        });

        it('ignores a section that is not on the page', async () => {
            await renderAt(ALPHA);
            await act(async () => {
                mockPageProps.current.jumpToSection('not-here');
            });
            expect(mockPageProps.current.activeSection).toBeNull();
            expect(window.scrollTo).not.toHaveBeenCalled();
        });
    });

    describe('re-rendering', () => {
        it('does not remount the article body when the page re-renders (e.g. on a window resize)', async () => {
            await renderAt(ALPHA);
            expect(mockMounts.alpha).toBe(1);

            const original = window.innerWidth;
            await act(async () => {
                Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: original + 123 });
                window.dispatchEvent(new Event('resize'));
            });

            expect(screen.getByTestId('body-alpha')).toBeInTheDocument();
            expect(mockMounts.alpha).toBe(1);
            Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: original });
        });
    });
});
