/**
 * SankeyFlowVertical.jsx
 * Created by Kevin Li 3/27/17
 */

import React from 'react';
import PropTypes from 'prop-types';
import { interpolateNumber } from 'd3-interpolate';

const buildFlowPath = ({ startX, endX, width, length }) => {
    const midY = interpolateNumber(2, length)(0.5);
    const startRight = startX + width;
    const endRight = endX + width;

    return [
        // left edge: start above the origin, then run down to it
        `M${startX},-2L${startX},0`,
        // curve from the start to the end along the left edge
        `C${startX},${midY} ${endX},${midY} ${endX},${length}`,
        // run past the end, then across the flow's width
        `L${endX},${length + 2} L${endRight},${length + 2}`,
        // back up to the end of the curve
        `L${endRight},${length}`,
        // curve back along the right edge to the start
        `C${endRight},${midY} ${startRight},${midY} ${startRight},0`,
        // run up past the origin and close
        `L${startRight},-2Z`
    ].join('');
};

const propTypes = {
    startX: PropTypes.number,
    endX: PropTypes.number,
    width: PropTypes.number,
    length: PropTypes.number,
    description: PropTypes.string,
    style: PropTypes.object
};

const SankeyFlowVertical = ({
    startX, endX, width, length, description = '', style
}) => {
    if (width <= 0) {
        return null;
    }

    return (
        <g
            transform="translate(0,0)"
            aria-label={description}>
            <desc>{description}</desc>
            <path
                className="flow-path"
                d={buildFlowPath({ startX, endX, width, length })}
                style={style} />
        </g>
    );
};

SankeyFlowVertical.propTypes = propTypes;
export default SankeyFlowVertical;
