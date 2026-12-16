/**
 * SpendingByCategoriesChart-test.jsx
 */

import React from 'react';
import { render } from '@testing-library/react';

import SpendingByCategoriesChart from 'components/search/resultsView/categories/SpendingByCategoriesChart';

let mockXAxisProps;

jest.mock('recharts', () => ({
    ResponsiveContainer: ({ children }) => <div>{children}</div>,
    BarChart: ({ children }) => <div>{children}</div>,
    Bar: ({ children }) => <div>{children}</div>,
    YAxis: () => null,
    LabelList: () => null,
    Text: ({ children }) => <span>{children}</span>,
    XAxis: (props) => {
        mockXAxisProps = props;
        return null;
    }
}));

jest.mock('hooks/useIsMobile', () => () => ({ isTablet: false, isDesktopSm: false }));
jest.mock('components/search/resultsView/categories/CustomTick', () => () => null);

const renderChart = (dataSeries) => render(
    <SpendingByCategoriesChart
        dataSeries={dataSeries}
        labelSeries={dataSeries.map((v, i) => `label ${i}`)}
        descriptions={dataSeries.map((v, i) => `desc ${i}`)}
        linkSeries={dataSeries.map((v, i) => `link${i}`)}
        hash="abc"
        scope="award" />
);

describe('SpendingByCategoriesChart x-axis domain', () => {
    beforeEach(() => {
        mockXAxisProps = undefined;
    });

    it('starts the axis at the minimum value when all values are positive', () => {
        renderChart([1000, 1005]);
        const [min, max] = mockXAxisProps.domain;
        expect(min(1000)).toBe(1000);
        expect(max).toBe('auto');
    });

    it('starts the axis at 0 when the minimum value is 0', () => {
        renderChart([0, 500]);
        expect(mockXAxisProps.domain[0](0)).toBe(0);
    });

    it('extends the axis by 15% when there are negative values', () => {
        renderChart([-100, 500]);
        expect(mockXAxisProps.domain[0](-100)).toBeCloseTo(-115);
    });
});
