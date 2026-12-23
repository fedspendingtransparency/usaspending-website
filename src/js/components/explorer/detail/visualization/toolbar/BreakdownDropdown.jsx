/**
 * BreakdownDropdown.jsx
 * Created by Kevin Li 8/17/17
 */

import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router';

import { dropdownScopes, icons, rootScopes } from 'dataMapping/explorer/dropdownScopes';
import { sidebarTypes } from 'dataMapping/explorer/sidebarStrings';
import ViewTypeButton from 'components/sharedComponents/buttons/ViewTypeButton';
import DropdownItem from './DropdownItem';

const propTypes = {
    isRoot: PropTypes.bool,
    active: PropTypes.object,
    trail: PropTypes.array,
    root: PropTypes.string,
    changeSubdivisionType: PropTypes.func,
    changeView: PropTypes.func,
    viewType: PropTypes.string
};

const BreakdownDropdown = (props) => {
    const [expanded, setExpanded] = useState(false);
    const history = useNavigate();

    const wrapperRef = useRef(null);

    const handleClickOutside = useCallback((event) => {
        if (expanded && wrapperRef?.current && !wrapperRef?.current.contains(event.target)) {
            setExpanded(false);
        }
    });

    const { options, active } = useMemo(() => {
        if (props.isRoot) {
            // we're at the root level, so populate the full list
            return { options: rootScopes, active: props.root };
        }

        // we're not at the root, so we need to determine our current position in the tree using
        // the last filter that was applied
        const optionTree = dropdownScopes[props.root];
        const lastTrailItem = props.trail[props.trail.length - 1];
        const lastFilter = lastTrailItem.subdivision;

        const currentIndex = Math.min(optionTree.indexOf(lastFilter),
            optionTree.length - 1);
        const accountDepth = optionTree.indexOf('federal_account');

        // at or above the Federal Account level, hide program activity
        // (filter, not splice, so the shared dropdownScopes array is never mutated)
        const visibleTree = currentIndex <= accountDepth ? 
            optionTree.filter((scope) => scope !== 'program_activity') :
            optionTree;

        return {
            options: visibleTree.slice(currentIndex),
            active: props.active.subdivision
        };
    }, [props.isRoot, props.root, props.trail, props.active]);

    useEffect(() => {
        if (!expanded) return undefined;
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
        /* eslint-disable react-hooks/exhaustive-deps */
    }, [expanded]);

    const toggleMenu = () => {
        setExpanded((prevState) => !prevState);
    };

    const pickItem = (item) => {
        setExpanded(false);
        if (props.isRoot && item !== props.root) {
            // TODO redirect to the correct root URL
            history(`/explorer/${item}`);
        }
        else if (!props.isRoot) {
            props.changeSubdivisionType(item);
        }
    };

    let dropdown = null;
    if (expanded) {
        const items = options.map((option) => (
            <DropdownItem
                key={option}
                value={option}
                pickItem={pickItem} />
        ));
        dropdown = (
            <ul className="dropdown__menu">
                {items}
            </ul>
        );
    }

    let icon = null;
    const IconType = icons[active];
    if (IconType) {
        icon = <IconType />;
    }

    return (
        <div className="explorer-toolbar" ref={wrapperRef}>
            <div className="explorer-toolbar__breakdown">
                <div className="breakdown__label">
                    See the breakdown by:
                </div>
                <div className="breakdown__dropdown">
                    <button
                        className="dropdown__selection"
                        onClick={toggleMenu}>
                        <div className="dropdown__icon">
                            {icon}
                        </div>
                        <div className="dropdown__label">
                            {sidebarTypes[active]}
                        </div>
                        <div className="dropdown__arrow">
                            <FontAwesomeIcon icon="angle-down" />
                        </div>
                    </button>

                    {dropdown}
                </div>
            </div>
            <div className="view-buttons">
                <ViewTypeButton
                    value="treemap"
                    label="Treemap"
                    icon="th-large"
                    active={props.viewType === 'treemap'}
                    changeView={props.changeView} />
                <ViewTypeButton
                    value="table"
                    label="Table"
                    icon="table"
                    active={props.viewType === 'table'}
                    changeView={props.changeView} />
            </div>
        </div>
    );
};

BreakdownDropdown.propTypes = propTypes;
export default BreakdownDropdown;
