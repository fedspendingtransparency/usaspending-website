/**
 * BarChartStacked-test.jsx
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

import BarChartStacked from 'components/account/visualizations/time/chart/BarChartStacked';
import { buildYRange } from 'components/account/visualizations/time/chart/calculations';

jest.mock('components/account/visualizations/time/chart/calculations', () => {
    const actual = jest.requireActual('components/account/visualizations/time/chart/calculations');
    return { ...actual, buildYRange: jest.fn(actual.buildYRange) };
});

const stacks = [
    { name: 'outlay', type: 'line', color: '#fba302' },
    { name: 'obligation', type: 'bar', color: '#5c7480' },
    { name: 'unobligated', type: 'bar', color: '#a0bac4' }
];

const legend = [
    { color: '#fba302', label: 'Outlay', offset: 0, mobileOffset: 0 },
    { color: '#5c7480', label: 'Obligations Incurred', offset: 84, mobileOffset: 24 },
    { color: '#a0bac4', label: 'Unobligated Balance', offset: 220, mobileOffset: 48 }
];

const point = (description, top, bottom, value) => ({
    description, top, bottom, value
});

const data = {
    allY: [0, 50, 100, 200, 60, 120, 300],
    xSeries: ['FY 2020', 'FY 2021'],
    ySeries: [
        {
            outlay: point('Outlay', 50, 50, 50),
            obligation: point('Obligation', 100, 0, 100),
            unobligated: point('Unobligated', 250, 100, 150)
        },
        {
            outlay: point('Outlay', 60, 60, 60),
            obligation: point('Obligation', 120, 0, 120),
            unobligated: point('Unobligated', 300, 120, 180)
        }
    ],
    stacks
};

const setup = (props = {}) => {
    const handlers = {
        showTooltip: jest.fn(),
        hideTooltip: jest.fn(),
        toggleTooltip: jest.fn()
    };
    const utils = render(
        <BarChartStacked
            width={800}
            height={400}
            data={data}
            legend={legend}
            {...handlers}
            {...props} />
    );
    return { ...utils, ...handlers };
};

describe('BarChartStacked', () => {
    describe('when there is no data to draw', () => {
        it('renders nothing when data is undefined', () => {
            const { container } = setup({ data: undefined });
            expect(container).toBeEmptyDOMElement();
        });

        it('renders nothing when xSeries is empty', () => {
            const { container } = setup({ data: { ...data, xSeries: [] } });
            expect(container).toBeEmptyDOMElement();
        });
    });

    describe('with data', () => {
        it('renders an svg sized from the width and height props, plus 40px of top room', () => {
            const { container } = setup();
            const svg = container.querySelector('svg.bar-graph');
            expect(svg).toHaveAttribute('width', '800');
            expect(svg).toHaveAttribute('height', '440');
        });

        it('renders both axes with descriptive text', () => {
            setup();
            expect(screen.getByText('X-Axis')).toBeInTheDocument();
            expect(screen.getByText('Y-Axis')).toBeInTheDocument();
            expect(screen.getByText(
                'The X-axis of the chart, showing a range of values from FY 2020 to FY 2021.'
            )).toBeInTheDocument();
            expect(screen.getByText(/The Y-axis of the chart, showing a range of values from \$0/))
                .toBeInTheDocument();
        });

        it('renders an x axis label for every period', () => {
            setup();
            expect(screen.getByText('FY 2020', { selector: 'text' })).toBeInTheDocument();
            expect(screen.getByText('FY 2021', { selector: 'text' })).toBeInTheDocument();
        });

        it('renders $0 as the y axis zero label', () => {
            setup();
            expect(screen.getByText('$0')).toBeInTheDocument();
        });

        it('renders a bar group per period with two bars and one outlay line each', () => {
            const { container } = setup();
            const groups = container.querySelectorAll('g.bar-group');
            expect(groups).toHaveLength(2);
            groups.forEach((group) => {
                expect(group.querySelectorAll('rect.stacked-bar-item')).toHaveLength(2);
                expect(group.querySelectorAll('line.outlay-line')).toHaveLength(1);
                expect(group.querySelectorAll('rect.hit-zone')).toHaveLength(1);
            });
        });

        it('renders accessible descriptions for each stacked item', () => {
            setup();
            expect(screen.getByText('Obligation in FY 2020: $100')).toBeInTheDocument();
            expect(screen.getByText('Unobligated in FY 2021: $180')).toBeInTheDocument();
            expect(screen.getByText('Outlay in FY 2020: $50')).toBeInTheDocument();
        });

        it('scales bar heights against the y range', () => {
            // graph height is 400 - 50 (default bottom padding) = 350, y range is 0 - 300
            const { container } = setup();
            const bars = container.querySelectorAll('g.bar-group')[0]
                .querySelectorAll('rect.stacked-bar-item');
            // stack is reversed for rendering: unobligated (100 - 250) first, obligation (0 - 100) last
            expect(Number(bars[0].getAttribute('height'))).toBeCloseTo((150 / 300) * 350);
            expect(Number(bars[0].getAttribute('y'))).toBeCloseTo(350 - ((250 / 300) * 350));
            expect(Number(bars[1].getAttribute('height'))).toBeCloseTo((100 / 300) * 350);
            expect(Number(bars[1].getAttribute('y'))).toBeCloseTo(350 - ((100 / 300) * 350));
        });

        it('applies each stack color', () => {
            const { container } = setup();
            const bars = container.querySelectorAll('g.bar-group')[0]
                .querySelectorAll('rect.stacked-bar-item');
            expect(bars[0]).toHaveAttribute('fill', '#a0bac4');
            expect(bars[1]).toHaveAttribute('fill', '#5c7480');
        });

        it('renders the legend', () => {
            setup();
            expect(screen.getByText('Outlay')).toBeInTheDocument();
            expect(screen.getByText('Obligations Incurred')).toBeInTheDocument();
            expect(screen.getByText('Unobligated Balance')).toBeInTheDocument();
        });
    });

    describe('padding', () => {
        it('positions the legend using the default left padding', () => {
            const { container } = setup();
            const legendGroup = container.querySelector('g.legend-container');
            expect(legendGroup.getAttribute('transform')).toMatch(/^translate\(70,\s*380\)$/);
        });

        it('uses a custom padding when provided', () => {
            const { container } = setup({ padding: { left: 100, bottom: 80 } });
            const legendGroup = container.querySelector('g.legend-container');
            expect(legendGroup.getAttribute('transform')).toMatch(/^translate\(100,\s*380\)$/);
            const yAxis = container.querySelector('g.bar-axis');
            expect(yAxis).toHaveAttribute('transform', 'translate(100,0)');
        });

        it('shrinks the graph height by the bottom padding', () => {
            // graph height is 400 - 80 = 320, y range is 0 - 300
            const { container } = setup({ padding: { left: 70, bottom: 80 } });
            const bars = container.querySelectorAll('g.bar-group')[0]
                .querySelectorAll('rect.stacked-bar-item');
            expect(Number(bars[1].getAttribute('height'))).toBeCloseTo((100 / 300) * 320);
        });
    });

    describe('negative values', () => {
        const negativeData = {
            allY: [-100, 100],
            xSeries: ['FY 2020'],
            ySeries: [
                {
                    outlay: point('Outlay', 0, 0, 0),
                    // spans zero: drawn from the x axis down to the negative value
                    obligation: point('Obligation', -50, 0, -50),
                    // entirely negative: drawn between the two negative points
                    unobligated: point('Unobligated', -100, -50, -50)
                }
            ],
            stacks
        };

        it('draws bars that cross or sit below zero with positive heights', () => {
            // graph height 350, y range -100 - 100, so zero sits at 175 and 1 unit = 1.75px
            const { container } = setup({ data: negativeData });
            const bars = container.querySelectorAll('rect.stacked-bar-item');
            const [unobligated, obligation] = Array.from(bars);

            expect(Number(obligation.getAttribute('y'))).toBeCloseTo(175);
            expect(Number(obligation.getAttribute('height'))).toBeCloseTo(87.5);

            expect(Number(unobligated.getAttribute('y'))).toBeCloseTo(262.5);
            expect(Number(unobligated.getAttribute('height'))).toBeCloseTo(87.5);
        });
    });

    describe('tooltip interactions', () => {
        it('shows the tooltip for a period on mouse enter', () => {
            const { container, showTooltip } = setup();
            const hitZone = container.querySelectorAll('rect.hit-zone')[1];
            fireEvent.mouseEnter(hitZone);

            expect(showTooltip).toHaveBeenCalledTimes(1);
            const tooltip = showTooltip.mock.calls[0][0];
            expect(tooltip.xValue).toEqual('FY 2021');
            expect(tooltip.values).toEqual([
                { label: 'Outlay', value: '$60', type: 'outlay' },
                { label: 'Obligation', value: '$120', type: 'obligation' },
                { label: 'Unobligated', value: '$180', type: 'unobligated' }
            ]);
        });

        it('hides the tooltip on mouse leave', () => {
            const { container, hideTooltip } = setup();
            fireEvent.mouseLeave(container.querySelector('rect.hit-zone'));
            expect(hideTooltip).toHaveBeenCalledTimes(1);
        });

        it('toggles the tooltip on touch', () => {
            const { container, toggleTooltip } = setup();
            fireEvent.touchStart(container.querySelector('rect.hit-zone'));
            expect(toggleTooltip).toHaveBeenCalledTimes(1);
            expect(toggleTooltip.mock.calls[0][0].xValue).toEqual('FY 2020');
        });
    });

    describe('updates', () => {
        beforeEach(() => {
            buildYRange.mockClear();
        });

        it('does not recalculate the chart when only unrelated props change', () => {
            const { rerender } = setup();
            expect(buildYRange).toHaveBeenCalledTimes(1);

            // new handler functions on every render, same data, size and (default) padding
            rerender(
                <BarChartStacked
                    width={800}
                    height={400}
                    data={data}
                    legend={legend}
                    showTooltip={jest.fn()}
                    hideTooltip={jest.fn()}
                    toggleTooltip={jest.fn()} />
            );

            expect(buildYRange).toHaveBeenCalledTimes(1);
        });

        it('recalculates the chart when width changes', () => {
            const { container, rerender } = setup();
            const before = container.querySelector('g.bar-axis').outerHTML;

            rerender(
                <BarChartStacked
                    width={400}
                    height={400}
                    data={data}
                    legend={legend}
                    showTooltip={jest.fn()}
                    hideTooltip={jest.fn()}
                    toggleTooltip={jest.fn()} />
            );

            expect(container.querySelector('svg.bar-graph')).toHaveAttribute('width', '400');
            expect(container.querySelector('g.bar-axis').outerHTML).not.toEqual(before);
        });

        it('clears the chart when data becomes empty', () => {
            const { container, rerender } = setup();
            expect(container.querySelector('svg')).toBeInTheDocument();

            rerender(
                <BarChartStacked
                    width={800}
                    height={400}
                    data={{ ...data, xSeries: [] }}
                    legend={legend}
                    showTooltip={jest.fn()}
                    hideTooltip={jest.fn()}
                    toggleTooltip={jest.fn()} />
            );

            expect(container).toBeEmptyDOMElement();
        });
    });
});
