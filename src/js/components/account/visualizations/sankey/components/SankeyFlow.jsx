/**
 * SankeyFlow.jsx
 * Created by Kevin Li 3/27/17
 */

import React from 'react';
import PropTypes from 'prop-types';
import { interpolateNumber } from 'd3-interpolate';

const buildFlowPath = ({ startY, endY, height, length }) => {
    // the flow runs from x=2 to x=length; both curve control points sit at the midpoint
    const midX = interpolateNumber(2, length)(0.5);
    const startBottom = startY + height;
    const endBottom = endY + height;

    return [
        // top edge: start at (0, startY), move right 2px to account for the 2px offset
        `M0,${startY}L2,${startY}`,
        // curve to the end (length, endY)
        `C${midX},${startY} ${midX},${endY} ${length},${endY}`,
        // move right 4px more to account for the offset, then down by height
        `L${length + 4},${endY}`,
        ` L${length + 4},${endBottom}`,
        // move left to length, then curve back to the starting x at the bottom
        `L${length},${endBottom}`,
        `C${midX},${endBottom} ${midX},${startBottom} 2,${startBottom}`,
        // move left 2px to end the path, then close it
        `L0,${startBottom}Z`
    ].join('');
};

const propTypes = {
    startY: PropTypes.number,
    endY: PropTypes.number,
    height: PropTypes.number,
    length: PropTypes.number,
    description: PropTypes.string,
    style: PropTypes.object
};

const SankeyFlow = ({
    startY, endY, height, length, description = '', style
}) => {
    if (height <= 0) {
        return null;
    }

    return (
        <g
            transform="translate(-2,0)"
            aria-label={description}>
            <desc>{description}</desc>
            <path
                className="flow-path"
                d={buildFlowPath({ startY, endY, height, length })}
                style={style} />
        </g>
    );
};

SankeyFlow.propTypes = propTypes;
export default SankeyFlow;
