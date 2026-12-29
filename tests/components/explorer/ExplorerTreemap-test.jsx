/**
 * @jest-environment jsdom
 *
 * ExplorerTreemap-test.jsx
 */

import React from 'react';
import { List } from 'immutable';
// eslint-disable-next-line import/no-unresolved
import { renderWithoutRouter, screen } from 'test-utils';
import ExplorerTreemap from 'components/explorer/detail/visualization/treemap/ExplorerTreemap';
import { mockApiResponse } from '../../containers/explorer/detail/mockData';

// measureText appends a canvas to #app, which doesn't exist in jsdom
jest.mock('helpers/textMeasurement', () => ({
    measureTreemapHeader: jest.fn(() => 10),
    measureTreemapValue: jest.fn(() => 10)
}));

const defaultProps = {
    isLoading: false,
    width: 800,
    height: 500,
    total: 100,
    data: new List(mockApiResponse.results),
    goDeeper: jest.fn(),
    showTooltip: jest.fn(),
    hideTooltip: jest.fn(),
    goToUnreported: jest.fn()
};

const renderTreemap = (props = {}) =>
    renderWithoutRouter(<ExplorerTreemap {...defaultProps} {...props} />);

const cellCount = (container) => container.querySelectorAll('svg.treemap rect').length;

describe('ExplorerTreemap', () => {
    it('renders one cell per data item', () => {
        const { container } = renderTreemap();
        expect(cellCount(container)).toBe(3);
    });

    it('renders an empty chart when there is no data', () => {
        const { container } = renderTreemap({ data: new List() });
        expect(container.querySelector('svg.treemap')).toBeInTheDocument();
        expect(cellCount(container)).toBe(0);
    });

    it('renders nothing when width is 0', () => {
        const { container } = renderTreemap({ width: 0 });
        expect(container).toBeEmptyDOMElement();
    });

    it('recomputes cells when data changes', () => {
        const { container, rerender } = renderTreemap();
        rerender(
            <ExplorerTreemap
                {...defaultProps}
                data={new List(mockApiResponse.results.slice(0, 1))} />
        );
        expect(cellCount(container)).toBe(1);
    });

    it('shows the loading message while loading', () => {
        renderTreemap({ isLoading: true });
        expect(screen.getByText('Gathering your data...')).toBeInTheDocument();
    });
});
