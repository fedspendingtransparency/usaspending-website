import { Button } from "data-transparency-ui";
import React, { useCallback, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import PropTypes from "prop-types";

import { useSelector } from "react-redux";
import useResizeObserver from 'hooks/useResizeObserver';
import { getUrlHash } from 'helpers/searchHelper';
import { logExpandEvent } from 'containers/search/helpers/searchEvents';

const propTypes = {
    appliedFilters: PropTypes.object,
    expandedFilters: PropTypes.bool,
    setExpandedFilters: PropTypes.func
};

const ExpandFiltersButton = ({ appliedFilters, expandedFilters, setExpandedFilters }) => {
    const [needExpandButton, setNeedExpandButton] = useState(false);

    const isSearchActive = useSelector((state) => state.sidebar.isSearchActive);

    const chevronIcon = useMemo(() => (
        <FontAwesomeIcon icon={expandedFilters ? "chevron-up" : "chevron-down"} />
    ), [expandedFilters]);

    const onClick = useCallback(() => setExpandedFilters((prevState) => {
        logExpandEvent(!prevState ? "Expand" : "Collapse", getUrlHash(), isSearchActive);

        return !prevState;
    }), [setExpandedFilters, isSearchActive]);

    const onKeyUp = useCallback((e) => {
        e.persist();
        if (e.key === 'Enter') onClick();
    }, [onClick]);

    // re-measure whenever the content box changes size (window resize, sidebar toggle, the bar going from
    // display: none to visible), since the filter chips wrap differently at different widths. It also re-measures
    // when the applied filters change, because the box stays at its max-height while content grows beyond it
    useResizeObserver(
        ".search-top-filters-content",
        (content) => setNeedExpandButton(content.scrollHeight > 124),
        [appliedFilters]
    );

    if (!needExpandButton) return (<></>);

    return (
        <Button
            onClick={onClick}
            onKeyUp={onKeyUp}
            copy={`${expandedFilters ? "Collapse" : "Expand"} active filters`}
            buttonTitle="filter modal"
            buttonSize="sm"
            buttonType="text"
            backgroundColor="light"
            imageAlignment="right"
            image={chevronIcon} />
    );
};

ExpandFiltersButton.propTypes = propTypes;
export default ExpandFiltersButton;
