/**
 * @jest-environment jsdom
 *
 * ArticleList-test.jsx
 */
/* eslint-disable react/prop-types, react/display-name -- small mock components */

import React from 'react';
import { renderToString } from 'react-dom/server';
import { render, screen, fireEvent } from '@testing-library/react';
import ArticleList from '../../../src/js/components/featuredContent/list/ArticleList';

jest.mock('data-transparency-ui', () => ({
    FlexGridRow: ({ children }) => <div>{children}</div>,
    FlexGridCol: ({ children }) => <div>{children}</div>,
    Picker: ({ options, selectedOption }) => (
        <div data-testid="picker" data-selected={selectedOption}>
            {options.map((option) => (
                <button key={option.name} type="button" onClick={option.onClick}>{option.name}</button>
            ))}
        </div>
    )
}));
jest.mock('components/featuredContent/articleCard/ArticleCard', () => ({ title }) => (
    <li data-testid="card">{title}</li>
));
jest.mock('helpers/featuredContent/featuredContentHelper', () => ({
    ...jest.requireActual('helpers/featuredContent/featuredContentHelper'),
    getThumbnailPath: () => '',
    getPrimaryFill: () => '#000'
}));

const articles = [
    { title: 'Published A', taxonomy: 'Tax', created_date: '2020-01-01' },
    { title: 'Future B', taxonomy: 'Tax', created_date: '2099-01-01' },
    { title: 'Hidden C', taxonomy: 'Tax', created_date: '2021-01-01', hidden: true },
    { title: 'Published D', taxonomy: 'Tax', created_date: '2022-06-01' }
];

const renderedTitles = () => screen.queryAllByTestId('card').map((card) => card.textContent);

describe('ArticleList', () => {
    it('is already sorted newest first, without unpublished or hidden articles, on the very first render', () => {
        // renderToString runs no effects, so this is exactly what the first paint shows
        const html = renderToString(<ArticleList articles={articles} />);
        const titles = [...html.matchAll(/data-testid="card"[^>]*>([^<]+)</g)].map((match) => match[1]);
        expect(titles).toEqual(['Published D', 'Published A']);
    });

    it('starts with "Newest" selected in the sort picker', () => {
        const html = renderToString(<ArticleList articles={articles} />);
        expect(html).toContain('data-selected="Newest"');
    });

    it('re-sorts when the sort order changes', () => {
        render(<ArticleList articles={articles} />);
        expect(renderedTitles()).toEqual(['Published D', 'Published A']);

        fireEvent.click(screen.getByRole('button', { name: 'Oldest' }));
        expect(renderedTitles()).toEqual(['Published A', 'Published D']);
        expect(screen.getByTestId('picker')).toHaveAttribute('data-selected', 'Oldest');

        fireEvent.click(screen.getByRole('button', { name: 'Newest' }));
        expect(renderedTitles()).toEqual(['Published D', 'Published A']);
    });

    it('does not reorder the articles it was given', () => {
        const given = [...articles];
        render(<ArticleList articles={given} />);
        fireEvent.click(screen.getByRole('button', { name: 'Oldest' }));
        expect(given.map((article) => article.title)).toEqual(articles.map((article) => article.title));
    });

    it('updates when the articles prop changes', () => {
        const { rerender } = render(<ArticleList articles={articles} />);
        expect(renderedTitles()).toEqual(['Published D', 'Published A']);

        rerender(<ArticleList articles={[{ title: 'Only One', taxonomy: 'Tax', created_date: '2023-01-01' }]} />);
        expect(renderedTitles()).toEqual(['Only One']);
    });
});
