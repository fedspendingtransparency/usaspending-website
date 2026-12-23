import { Button } from "data-transparency-ui";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import PropTypes from "prop-types";

import { useSelector } from "react-redux";
import useIsMobile from 'hooks/useIsMobile';
import { getUrlHash } from 'helpers/searchHelper';
import { logExpandEvent } from 'containers/search/helpers/searchEvents';

const propTypes = {
    appliedFilters: PropTypes.object,
    expandedFilters: PropTypes.bool,
    setExpandedFilters: PropTypes.func
};

const ExpandFiltersButton = ({ appliedFilters, expandedFilters, setExpandedFilters }) => {
    const [needExpandButton, setNeedExpandButton] = useState(false);

    const { isMedium } = useIsMobile();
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

    useEffect(() => {
        setNeedExpandButton(
            document
                .querySelector(".search-top-filters-content")
                ?.offsetHeight > 124
        );
    // re-measure when crossing the mobile breakpoint, since the filter content wraps differently
    }, [appliedFilters, isMedium]);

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
