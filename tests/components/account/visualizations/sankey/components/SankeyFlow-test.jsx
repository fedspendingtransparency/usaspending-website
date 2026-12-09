/**
 * SankeyFlow-test.jsx
 */

import React from 'react';
import { render, screen } from '@testing-library/react';

import SankeyFlow from 'components/account/visualizations/sankey/components/SankeyFlow';

const defaultProps = {
    startY: 10,
    endY: 30,
    height: 5,
    length: 100,
    description: 'Test flow'
};

const renderFlow = (props = {}) => render(
    <svg>
        <SankeyFlow {...defaultProps} {...props} />
    </svg>
);

describe('SankeyFlow', () => {
    it('renders the flow path with the expected geometry', () => {
        const { container } = renderFlow();

        const path = container.querySelector('path.flow-path');
        expect(path).toBeInTheDocument();
        expect(path).toHaveAttribute(
            'd',
            'M0,10L2,10C51,10 51,30 100,30L104,30 L104,35L100,35C51,35 51,15 2,15L0,15Z'
        );
    });

    it('exposes the description to assistive technology', () => {
        const { container } = renderFlow();

        expect(screen.getByLabelText('Test flow')).toBeInTheDocument();
        expect(container.querySelector('desc')).toHaveTextContent('Test flow');
    });

    it('applies the style prop to the path', () => {
        const { container } = renderFlow({ style: { fill: 'red' } });

        expect(container.querySelector('path.flow-path')).toHaveStyle({ fill: 'red' });
    });

    it('updates the path when props change', () => {
        const { container, rerender } = renderFlow();
        const before = container.querySelector('path.flow-path').getAttribute('d');

        rerender(
            <svg>
                <SankeyFlow {...defaultProps} endY={50} />
            </svg>
        );

        const after = container.querySelector('path.flow-path').getAttribute('d');
        expect(after).not.toEqual(before);
        expect(after).toContain('100,50');
    });

    it.each([0, -1])('renders nothing when height is %i', (height) => {
        const { container } = renderFlow({ height });

        expect(container.querySelector('path')).not.toBeInTheDocument();
        expect(container.querySelector('g')).not.toBeInTheDocument();
    });
});
