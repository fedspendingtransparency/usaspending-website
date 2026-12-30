import { Button } from "data-transparency-ui";
import React, { useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import PropTypes from "prop-types";
import { useSearchParams } from "react-router";

import { areFiltersEqual } from "../../../../helpers/searchHelper";
import {
    applyStagedFilters,
    resetAppliedFilters,
    setAppliedFilterCompletion
} from "../../../../redux/actions/search/appliedFilterActions";
import { clearAllFilters as clearStagedFilters } from "../../../../redux/actions/search/searchFilterActions";
import { resetMapLegendToggle } from "../../../../redux/actions/search/mapLegendToggleActions";
import { convertFiltersToAnalyticEvents, sendFieldCombinationsOnUpdate } from "../../../../containers/search/helpers/searchAnalytics";
import { initialState, initialStateDR } from '../../../../redux/reducers/search/searchFiltersReducer';

const propTypes = { appliedFilters: PropTypes.object };

const UpdateFiltersButton = ({ appliedFilters }) => {
    const dispatch = useDispatch();
    const [searchParams] = useSearchParams();
    const hash = searchParams.get("hash");
    const stagedFilters = useSelector((state) => state.filters);
    const isSearchActive = useSelector((state) => state.sidebar.isSearchActive);

    const closeIcon = useMemo(() => (<FontAwesomeIcon icon="times" />), []);
    const emptyFilters = areFiltersEqual(stagedFilters, initialState) ||
        areFiltersEqual(stagedFilters, initialStateDR);
    const equalFilters = areFiltersEqual(stagedFilters, appliedFilters);

    const onClick = useCallback(() => {
        dispatch(setAppliedFilterCompletion(false));

        if (emptyFilters) {
            dispatch(clearStagedFilters());
            dispatch(resetAppliedFilters());
            dispatch(resetMapLegendToggle());
        }
        else if (!equalFilters) {
            dispatch(applyStagedFilters(stagedFilters));
            dispatch(setAppliedFilterCompletion(true));
        }

        const events = convertFiltersToAnalyticEvents(stagedFilters);

        sendFieldCombinationsOnUpdate(events, "Advanced Search - Active Filters", "Update Filters", isSearchActive, hash);
    }, [dispatch, emptyFilters, equalFilters, stagedFilters, isSearchActive, hash]);

    const onKeyUp = useCallback((e) => {
        e.persist();
        if (e.key === 'Enter') onClick();
    }, [onClick]);

    if (equalFilters || emptyFilters) return (<></>);

    return (
        <Button
            onClick={onClick}
            onKeyUp={onKeyUp}
            copy="Update selected filters"
            buttonTitle="filter modal"
            buttonSize="sm"
            buttonType="text"
            backgroundColor="light"
            imageAlignment="right"
            image={closeIcon} />
    );
};

UpdateFiltersButton.propTypes = propTypes;
export default UpdateFiltersButton;
