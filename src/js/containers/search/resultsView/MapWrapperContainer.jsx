import React, { useState, useEffect, useMemo, memo } from 'react';
import PropTypes from 'prop-types';
import { bindActionCreators } from 'redux';
import { connect, useSelector } from 'react-redux';
import { uniqueId, keyBy } from 'lodash-es';

import { counties, congressionalDistricts } from 'dataMapping/search/geoTable';
import * as searchFilterActions from 'redux/actions/search/searchFilterActions';
import { setAppliedFilterCompletion } from 'redux/actions/search/appliedFilterActions';
import { updateMapLegendToggle } from 'redux/actions/search/mapLegendToggleActions';
import { stateCenterFromFips } from 'helpers/mapHelper';
import MapBroadcaster from 'helpers/mapBroadcaster';
import { getUrlHash } from "helpers/searchHelper";
import { logMapLayerChangeEvent, logMapScopeEvent } from "../helpers/searchEvents";

import GeoVisualizationSection from 'components/search/visualizations/geo/GeoVisualizationSection';
import SearchSectionWrapper from '../../../components/search/resultsView/SearchSectionWrapper/SearchSectionWrapper';
import * as MoneyFormatter from '../../../helpers/moneyFormatter';
import { useStateFIPSByAbbreviation, useStateNameByFipsId, useStatebyCode } from '../../../hooks/useStateData';
import useFetchAllCountries from './useFetchAllCountries';
import useFetchSpendingByGeography, { apiScopes } from './useFetchSpendingByGeography';
import useCountryGeocode from './useCountryGeocode';

const propTypes = {
    reduxFilters: PropTypes.object,
    setAppliedFilterCompletion: PropTypes.func,
    noApplied: PropTypes.bool,
    mapLegendToggle: PropTypes.string,
    updateMapLegendToggle: PropTypes.func,
    className: PropTypes.string,
    scope: PropTypes.string,
    setScope: PropTypes.func,
    wrapperProps: PropTypes.object,
    hash: PropTypes.string,
    spendingLevel: PropTypes.string
};

const emptyData = {
    values: [],
    locations: [],
    rows: []
};

/**
 * parseGeoData
 * - creates locations, values, labels and table rows from api data
 * @returns {Object} - object with locations, values, labels and rows properties
 */
const parseGeoData = (rawAPIData, dataKey, stateNameByFipsId, stateNameFromCode) => {
    const values = [];
    const locations = [];
    const labels = {};
    const rows = [];

    rawAPIData.forEach((item) => {
        // state must not be null or empty string
        if (item.shape_code && item.shape_code !== '') {
            locations.push(item.shape_code);
            values.push(parseFloat(item[dataKey]));
            labels[item.shape_code] = {
                label: item.display_name,
                value: parseFloat(item[dataKey])
            };
            // for new search table
            const row = [];
            const stateCheck = item.shape_code.length < 3;
            const congressionalDistrictCheck = item.display_name.substring(2, 3) === '-';
            const countyCheck = parseInt(item.shape_code, 10);

            if (stateCheck) {
                row.state_territory = item.display_name;
            }
            else if (congressionalDistrictCheck) {
                row.congressional_district = item.display_name;
                row.state_territory = stateNameFromCode?.[item.display_name.substring(0, 2)];
            }
            else if (countyCheck) {
                row.county = item.display_name;
                row.state_territory = stateNameByFipsId?.[item.shape_code.substring(0, 2)];
            }
            else {
                row.country = item.display_name;
            }
            row.obligations = item.aggregated_amount;
            row.per_capita = item.per_capita;

            rows.push(row);
        }
    });

    return { values, locations, labels, rows };
};

// eslint-disable-next-line prefer-arrow-callback
const MapWrapperContainer = memo(function MapWrapperContainer(props) {
    const USACenterPoint = [-95.569430, 38.852892];
    const stateFIPSByAbbreviation = useStateFIPSByAbbreviation();
    const stateNameByFipsId = useStateNameByFipsId();
    const stateNameFromCode = useStatebyCode();
    const isSearchActive = useSelector((state) => state.sidebar.isSearchActive);

    // Create inverted mapping: FIPS -> Abbreviation
    const stateAbbreviationByFipsId = stateFIPSByAbbreviation ?
        Object.fromEntries(Object.entries(stateFIPSByAbbreviation).map(([abbr, fips]) => [fips, abbr])) :
        {};

    const [mapLayer, setMapLayer] = useState('state');
    const [visibleEntities, setVisibleEntities] = useState([]);
    const [hasMeasuredEntities, setHasMeasuredEntities] = useState(false);
    const [mapReadyCount, setMapReadyCount] = useState(0);
    const [loadingTiles, setLoadingTiles] = useState(true);
    const [center, setCenter] = useState(USACenterPoint);
    // when set, the map center comes from the geocode query instead of `center`
    const [geocodeCountry, setGeocodeCountry] = useState(null);
    const { center: geocodedCenter } = useCountryGeocode(geocodeCountry);

    // keep the previous center while loading or after an error;
    // fall back to the USA if Mapbox finds nothing
    const mapCenter = geocodeCountry && geocodedCenter !== undefined ?
        (geocodedCenter ?? USACenterPoint) :
        center;

    // a fixed center (from state FIPS or the USA default) overrides any pending geocode
    const setStaticCenter = (point) => {
        setGeocodeCountry(null);
        setCenter(point);
    };
    const [singleLocationSelected, setSingleLocationSelected] = useState({});
    const [sortDirection, setSortDirection] = useState('desc');
    const [activeField, setActiveField] = useState('obligations');
    const [wrapperScreens, setWrapperScreens] = useState({
        wrapperLoading: false,
        wrapperError: false,
        wrapperNoData: false
    });

    const [mapViewType, setMapViewType] = useState('chart');
    const mapListenersRef = React.useRef([]);

    const { countryAbbreviations: countries } = useFetchAllCountries();

    // mirrors loadingTiles for the map listeners, which are registered once and would
    // otherwise read a stale value
    const useEffectRef = React.useRef({
        loadingTiles: true
    });

    const completeDataSet = {
        country: countries,
        state: stateFIPSByAbbreviation ? Object.keys(stateFIPSByAbbreviation) : [],
        county: counties,
        congressionalDistrict: congressionalDistricts
    };

    const {
        rawAPIData,
        loading,
        error,
        noData
    } = useFetchSpendingByGeography(
        props.scope,
        mapLayer,
        completeDataSet[mapLayer],
        props.reduxFilters,
        props.spendingLevel,
        visibleEntities,
        props.setAppliedFilterCompletion,
        // in chart view wait until the map has reported its visible entities
        !props.noApplied && (mapViewType === 'table' || hasMeasuredEntities)
    );

    const mapToggleDataKey = props.mapLegendToggle === 'totalSpending' ? 'aggregated_amount' : 'per_capita';

    const parsed = useMemo(
        () => parseGeoData(rawAPIData, mapToggleDataKey, stateNameByFipsId, stateNameFromCode),
        [rawAPIData, mapToggleDataKey, stateNameByFipsId, stateNameFromCode]
    );

    const calculateCenterPoint = (location) => {
        if (location) {
            setGeocodeCountry(location);
        }
        else {
            setStaticCenter(USACenterPoint);
        }
    };

    const findMapCenterPointByLocation = (locationAbbrev) => {
        if (apiScopes[mapLayer] !== 'country') {
            setStaticCenter(stateCenterFromFips(stateFIPSByAbbreviation?.[locationAbbrev]));
        }
        else if (locationAbbrev !== 'USA') {
            calculateCenterPoint(locationAbbrev);
        }
        else {
            setStaticCenter(USACenterPoint);
        }
    };

    const areFirstTwoCharsEqual = (arr) => {
        if (!arr || arr.length === 0) {
            // Handle empty or null arrays
            return true;
        }

        const firstTwoCharsOfFirstElement = arr[0].substring(0, 2);

        return arr.every((element) => {
            // Ensure the element is a string and has at least two characters
            if (typeof element !== 'string' || element.length < 2) {
                return false; // Or handle this case based on your requirements
            }
            return element.substring(0, 2) === firstTwoCharsOfFirstElement;
        });
    };

    const data = noData ? emptyData : parsed;

    // the map only redraws when it gets a new hash, so refresh it whenever the data,
    // the layer, or the map's readiness changes
    const renderHash = useMemo(
        () => `geo-${uniqueId()}`,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [data, mapLayer, mapReadyCount]
    );

    const tableRows = useMemo(() => {
        const rows = noData ? [] : parsed.rows;
        const direction = sortDirection === 'asc' ? 1 : -1;
        return [...rows]
            .sort((a, b) => {
                if (a[activeField] < b[activeField]) {
                    return -direction;
                }
                if (a[activeField] > b[activeField]) {
                    return direction;
                }
                return 0;
            })
            .map((row) => Object.keys(row).map((key) => (
                key === 'obligations' || key === 'per_capita' ?
                    MoneyFormatter.formatMoneyWithPrecision(row[key], 0) :
                    row[key]
            )));
    }, [parsed, noData, activeField, sortDirection]);

    // new data starts out sorted by obligations, highest first
    useEffect(() => {
        setActiveField('obligations');
        setSortDirection('desc');
    }, [parsed]);

    // recenter the map when the data narrows to a single state, country, or the counties
    // and districts of one state
    useEffect(() => {
        const { locations } = data;
        if (locations.length === 0) {
            return;
        }

        if ((mapLayer === 'county' || mapLayer === 'congressionalDistrict') && areFirstTwoCharsEqual(locations)) {
            const stateAbbreviation = stateAbbreviationByFipsId?.[locations[0].substring(0, 2)];
            if (stateAbbreviation) {
                findMapCenterPointByLocation(stateAbbreviation);
            }
        }
        else if ((mapLayer === 'country' || mapLayer === 'state') && locations.length === 1) {
            findMapCenterPointByLocation(locations[0]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    const prepareFetch = (forced = false) => {
        if (useEffectRef.current?.loadingTiles) {
            // we can't measure visible entities if the tiles aren't loaded yet, so stop
            return;
        }

        MapBroadcaster.emit('measureMap', forced);
    };

    const mapLoaded = () => {
        setLoadingTiles(false);
        useEffectRef.current.loadingTiles = false;
        // a remounted map (e.g. returning from table view) is ready after the data it was
        // given at mount, and cached query data won't arrive again, so ask it to redraw
        setMapReadyCount((count) => count + 1);
    };

    const compareEntities = (entities) => {
        // check if the inbound list of entities is different from the existing visible entities
        const current = keyBy(visibleEntities);
        const inbound = keyBy(entities);

        for (const entity of entities) {
            if (!current[entity]) {
                // new entity entered view
                return true;
            }
        }

        for (const entity of visibleEntities) {
            if (!inbound[entity]) {
                // old entity exited view
                return true;
            }
        }

        return false;
    };

    const receivedEntities = (entities, forced) => {
        if (!forced) {
            // only check if the returned entities list has changed if this is not a forced update
            const changed = compareEntities(entities);
            if (!changed) {
                // nothing changed
                return;
            }
        }

        setHasMeasuredEntities(true);
        setVisibleEntities(entities);
    };

    const changeScope = (newScope) => {
        if (newScope === props.scope) {
            // scope has not changed
            return;
        }

        props.setScope(newScope);
    };

    const changeMapLayer = (layer) => {
        setMapLayer(layer);
        setLoadingTiles(true);
        useEffectRef.current.loadingTiles = true;

        logMapLayerChangeEvent(layer, getUrlHash(), isSearchActive);
    };

    const mapScopeLogic = (type) => {
        const selectedLocationByType = type === 'pop' ? 'selectedLocations' : 'selectedRecipientLocations';
        // there is only 1 item, place of performance
        if (props.reduxFilters[selectedLocationByType].size === 1) {
            const onlyObject = props.reduxFilters[selectedLocationByType].first().filter;
            setSingleLocationSelected(onlyObject);
            if (onlyObject.district_current || onlyObject.district_original) {
                changeMapLayer('congressionalDistrict');
                setStaticCenter(stateCenterFromFips(stateFIPSByAbbreviation?.[onlyObject.state]));
            }
            else if (onlyObject.county) {
                changeMapLayer('county');
                setStaticCenter(stateCenterFromFips(stateFIPSByAbbreviation?.[onlyObject.state]));
            }
            else if (onlyObject.state) {
                // do not change the map layer, it is already state
                setStaticCenter(stateCenterFromFips(stateFIPSByAbbreviation?.[onlyObject.state]));
            }
            else if (onlyObject.country !== 'USA') {
                changeMapLayer('country');
                calculateCenterPoint(onlyObject.country);
            }
            // defaults to state
        }
        else if (props.reduxFilters[selectedLocationByType].size > 1) {
            const onlyObject = props.reduxFilters[selectedLocationByType];
            let numStates = 0;
            let numCountries = 0;
            let numCounties = 0;
            let numCDs = 0;
            let international = false;
            for (const entry of onlyObject.entries()) {
                // key value pair [0] is key
                if (entry.length === 2) {
                    // country can be usa or international
                    if (entry[0].length === 3) {
                        if (entry[0] === 'USA') {
                            numCountries++;
                        }
                        else {
                            numCountries++;
                            international = true;
                        }
                    }
                    // country and state, ONLY USA
                    else if (entry[0].length === 6) {
                        numStates++;
                    }
                    else if (entry[0].length === 9 || entry[0].length === 10) {
                        // cd or county
                        if (entry[1].display.entity === 'County') {
                            numCounties++;
                        }
                        else if (entry[1].display.entity.includes('congressional district')) {
                            numCDs++;
                        }
                    }
                }
            }

            // change map layers based on make up of items
            if (numCountries === onlyObject.size) { // only countries
                changeMapLayer('country');
            }
            else if (numStates === onlyObject.size) { // only states
                changeMapLayer('state');
            }
            else if (numCounties === onlyObject.size) { // only counties
                changeMapLayer('county');
            }
            else if (numCDs === onlyObject.size) { // only cds
                changeMapLayer('congressionalDistrict');
            }
            else if ((numCDs + numCounties) === onlyObject.size ||
                (numStates + numCDs) === onlyObject.size ||
                (numStates + numCounties) === onlyObject.size) {
                changeMapLayer('state');
            }
            else if (international === true) {
                changeMapLayer('country');
            }
        }
        else if (
            props.reduxFilters[selectedLocationByType].size === 0 &&
            (
                props.reduxFilters.recipientDomesticForeign === 'foreign' ||
                props.reduxFilters.locationDomesticForeign === 'foreign'
            )
        ) {
            changeMapLayer('country');
        }
        else if (props.reduxFilters[selectedLocationByType].size === 0) {
            changeMapLayer('state');
        }
    };

    const updateMapScope = () => {
        if (
            props.reduxFilters.selectedLocations.size > 0 ||
            props.reduxFilters.locationDomesticForeign === 'foreign'
        ) {
            mapScopeLogic('pop');
        }

        if (
            props.reduxFilters.selectedRecipientLocations.size > 0 ||
            props.reduxFilters.recipientDomesticForeign === 'foreign'
        ) {
            mapScopeLogic('recipient');
        }

        if (props.reduxFilters.selectedLocations.size === 0 && props.reduxFilters.selectedRecipientLocations.size > 0) {
            changeScope('recipient_location');
        }
    };

    const standardColumns = [
        {
            title: 'obligations',
            displayName: ['Obligations'],
            right: true
        },
        {
            title: 'per_capita',
            displayName: ['Per Capita Obligations'],
            right: true
        }
    ];

    const columns = {
        state: [
            {
                title: 'state_territory',
                displayName: ['State or Territory'],
                right: false
            },
            ...standardColumns
        ],
        country: [
            {
                title: 'country',
                displayName: ['Country'],
                right: false
            },
            ...standardColumns
        ],
        county: [
            {
                title: 'county',
                displayName: ['County'],
                right: false
            },
            {
                title: 'state_territory',
                displayName: ['State or Territory'],
                right: false
            },
            ...standardColumns
        ],
        congressionalDistrict: [
            {
                title: 'congressional_district',
                displayName: ['Congressional District'],
                right: false
            },
            {
                title: 'state_territory',
                displayName: ['State or Territory'],
                right: false
            },
            ...standardColumns
        ]
    };

    const sortBy = (field, direction) => {
        setSortDirection(direction);
        setActiveField(field);
    };

    useEffect(() => {
        const doneListener = MapBroadcaster.on('mapMeasureDone', receivedEntities);
        mapListenersRef.current.push(doneListener);

        const measureListener = MapBroadcaster.on('mapReady', mapLoaded);
        mapListenersRef.current.push(measureListener);

        const movedListener = MapBroadcaster.on('mapMoved', prepareFetch);
        mapListenersRef.current.push(movedListener);

        updateMapScope();

        // log the initial event
        logMapScopeEvent(props.scope, getUrlHash(), isSearchActive);
        logMapLayerChangeEvent(mapLayer, getUrlHash(), isSearchActive);

        return () => {
            // remove any broadcast listeners
            mapListenersRef.current.forEach((listenerRef) => {
                MapBroadcaster.off(listenerRef.event, listenerRef.id);
            });
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!props.noApplied && mapViewType === 'chart') {
            prepareFetch(true);
            updateMapScope();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        props.reduxFilters,
        mapViewType,
        props.wrapperProps.selectedDropdownOption,
        props.spendingLevel
    ]);

    useEffect(() => {
        prepareFetch(true);
        logMapScopeEvent(props.scope, getUrlHash(), isSearchActive);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.scope]);

    useEffect(() => {
        prepareFetch(true);
    }, [mapLayer, loadingTiles]);

    useEffect(() => {
        if (mapViewType === 'chart') {
            setWrapperScreens({
                wrapperLoading: false,
                wrapperError: false,
                wrapperNoData: false
            });
        }
        else if (mapViewType === 'table') {
            setWrapperScreens({
                wrapperLoading: true,
                wrapperError: true,
                wrapperNoData: true
            });
        }
    }, [mapViewType]);

    return (
        <SearchSectionWrapper
            {...props.wrapperProps}
            isLoading={wrapperScreens.wrapperLoading ? loading : false}
            isError={wrapperScreens.wrapperError ? error : false}
            hasNoData={wrapperScreens.wrapperNoData ? noData : false}
            rows={tableRows}
            columns={columns[mapLayer]}
            sectionName="map"
            sortBy={sortBy}
            sortDirection={sortDirection}
            setSortDirection={setSortDirection}
            activeField={activeField}
            mapViewType={mapViewType}
            setMapViewType={setMapViewType}
            hash={props.hash}
            setActiveField={setActiveField}
            manualSort>
            <GeoVisualizationSection
                scope={props.scope}
                mapLayer={mapLayer}
                changeScope={changeScope}
                changeMapLayer={changeMapLayer}
                renderHash={renderHash}
                data={data}
                center={mapCenter}
                loading={loading}
                error={error}
                noResults={data.values.length === 0}
                mapLegendToggle={props.mapLegendToggle}
                updateMapLegendToggle={props.updateMapLegendToggle}
                spendingLevel={props.spendingLevel}
                className={props.className}
                isDefCodeInFilter={props.reduxFilters?.defCodes?.counts}
                singleLocationSelected={singleLocationSelected}
                newAdvancedSearch />
        </SearchSectionWrapper>
    );
});

MapWrapperContainer.propTypes = propTypes;

export default connect((state) => ({
    reduxFilters: state.appliedFilters.filters,
    noApplied: state.appliedFilters._empty,
    mapLegendToggle: state.searchMapLegendToggle,
    spendingLevel: state.searchView.spendingLevel
}),
(dispatch) => ({
    ...bindActionCreators(Object.assign({}, searchFilterActions,
        { setAppliedFilterCompletion }, { updateMapLegendToggle }),
    dispatch)
})
)(MapWrapperContainer);
