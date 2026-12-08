/**
 * SankeyFlowVertical-test.jsx
 */

import React from 'react';
import { render, screen } from '@testing-library/react';

import SankeyFlowVertical from 'components/account/visualizations/sankey/components/SankeyFlowVertical';

const defaultProps = {
    startX: 10,
    endX: 30,
    width: 5,
    length: 100,
    description: 'Test flow'
};

const renderFlow = (props = {}) => render(
    <svg>
        <SankeyFlowVertical {...defaultProps} {...props} />
    </svg>
);

const getPathData = (container) => container.querySelector('path.flow-path').getAttribute('d');

describe('SankeyFlowVertical', () => {
    it('renders the flow path with the expected geometry', () => {
        const { container } = renderFlow();

        const path = container.querySelector('path.flow-path');
        expect(path).toBeInTheDocument();
        expect(path).toHaveAttribute(
            'd',
            'M10,-2L10,0C10,51 30,51 30,100L30,102 L35,102L35,100C35,51 15,51 15,0L15,-2Z'
        );
    });

    it('exposes the description to assistive technology', () => {
        const { container } = renderFlow();

        expect(screen.getByLabelText('Test flow')).toBeInTheDocument();
        expect(container.querySelector('desc')).toHaveTextContent('Test flow');
    });

    it('defaults the description to an empty string', () => {
        const { container } = renderFlow({ description: undefined });

        expect(container.querySelector('desc')).toBeEmptyDOMElement();
    });

    it('applies the style prop to the path', () => {
        const { container } = renderFlow({ style: { fill: 'red' } });

        expect(container.querySelector('path.flow-path')).toHaveStyle({ fill: 'red' });
    });

    it.each([
        ['startX', { startX: 20 }, 'M20,-2'],
        ['endX', { endX: 50 }, '50,100'],
        ['length', { length: 200 }, '30,200'],
        ['width', { width: 8 }, 'L38,102']
    ])('updates the path when %s changes', (_name, change, expected) => {
        const { container, rerender } = renderFlow();
        const before = getPathData(container);

        rerender(
            <svg>
                <SankeyFlowVertical {...defaultProps} {...change} />
            </svg>
        );

        const after = getPathData(container);
        expect(after).not.toEqual(before);
        expect(after).toContain(expected);
    });

    it.each([0, -1])('renders nothing when width is %i', (width) => {
        const { container } = renderFlow({ width });

        expect(container.querySelector('path')).not.toBeInTheDocument();
        expect(container.querySelector('g')).not.toBeInTheDocument();
    });
});
