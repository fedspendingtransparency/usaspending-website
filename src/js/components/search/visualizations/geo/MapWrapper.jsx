/**
 * MapWrapper.jsx
 * Created by Kevin Li 2/14/17
 */

import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { cloneDeep, uniq } from 'lodash-es';
import GlobalConstants from '../../../../GlobalConstants';

import { setMapHasLoaded } from "redux/actions/search/searchViewActions";
import {
    calculateRange, firstSymbolId, mapboxSources, visualizationColors
} from '../../../../helpers/mapHelper';
import { prohibitedCountryCodes } from '../../../../helpers/search/visualizations/geoHelper';
import MapBroadcaster from '../../../../helpers/mapBroadcaster';
import MapBox from '../../../../components/sharedComponents/map/MapBox';
import MapLegend from '../../../../components/sharedComponents/map/MapLegend';
import MapFiltersToggle from "../../../../components/sharedComponents/map/MapFiltersToggle";
import AdvancedSearchMapFilters from "./AdvancedSearchMapFilters";
import { useStateFIPSByAbbreviation } from "../../../../hooks/useStateData";

const propTypes = {
    filters: PropTypes.object,
    activeFilters: PropTypes.object,
    awardTypeFilters: PropTypes.array,
    data: PropTypes.object,
    scope: PropTypes.string,
    renderHash: PropTypes.string,
    showHover: PropTypes.bool,
    selectedItem: PropTypes.object,
    showTooltip: PropTypes.func,
    hideTooltip: PropTypes.func,
    children: PropTypes.node,
    center: PropTypes.array,
    stateProfile: PropTypes.bool,
    mapLegendToggle: PropTypes.string,
    updateMapLegendToggle: PropTypes.func,
    stateInfo: PropTypes.object,
    amountTypeEnabled: PropTypes.bool,
    singleLocationSelected: PropTypes.object,
    tooltip: PropTypes.object
};

const mapLegendToggleData = [
    {
        title: 'Total Spending',
        value: 'totalSpending'
    },
    {
        title: 'Per Capita Spending',
        value: 'perCapita'
    }
];

const MapWrapper = ({
    filters,
    activeFilters,
    awardTypeFilters,
    data = {
        locations: [],
        values: []
    },
    scope = 'state',
    renderHash,
    showHover,
    selectedItem,
    showTooltip,
    hideTooltip,
    children = null,
    center: centerProp,
    stateProfile,
    mapLegendToggle,
    updateMapLegendToggle,
    stateInfo,
    amountTypeEnabled = true,
    singleLocationSelected,
    tooltip: TooltipComponent
}) => {
    const stateFIPSByAbbreviation = useStateFIPSByAbbreviation();
    const [mapLayers, setMapLayers] = useState({});
    const [mapReady, setMapReady] = useState(false);
    const [spendingScale, setSpendingScale] = useState({
        scale: null,
        segments: [],
        units: {}
    });
    const [center, setCenter] = useState(centerProp);
    const [isFiltersOpen, setIsFiltersOpen] = useState(true);

    const mapRef = useRef();
    const scopeRef = useRef(scope);

    const broadcastRef = useRef([]);
    const renderRef = useRef(null);
    const mapQueueRef = useRef({});

    const hideSource = (type) => {
        const layers = mapLayers[type];

        if (!layers) {
            // we haven't loaded the layer yet, stop
            return;
        }

        // hide the base layer
        mapRef.current.setLayoutProperty(layers.base, 'visibility', 'none');
        layers.highlights.forEach((highlight) => {
            // iterate through all the highlight layers and enable them
            mapRef.current.setLayoutProperty(highlight, 'visibility', 'none');
        });
    };

    const mouseOverLayer = (e) => {
        const source = mapboxSources[scope];
        // grab the filter ID from the GeoJSON feature properties
        const entityId = e.features[0].properties[source.filterKey];
        showTooltip(entityId, {
            x: e.originalEvent.offsetX,
            y: e.originalEvent.offsetY
        });
    };

    const mouseExitLayer = () => {
        hideTooltip();
    };

    const loadSource = (type) => {
        const baseLayer = `base_${type}`;
        const sourceRef = {
            base: baseLayer,
            highlights: []
        };

        // load the data source
        const source = mapboxSources[type];
        mapRef.current.addSource(type, {
            type: 'vector',
            url: source.url
        });

        // transform the source shapes into a base layer that will show the outline of all the
        // contents
        mapRef.current.addLayer({
            "id": baseLayer,
            "type": 'fill',
            "source": type,
            'source-layer': source.layer,
            "paint": {
                'fill-outline-color': 'rgba(0,0,0,0.3)',
                'fill-color': 'rgba(0,0,0,0)'
            }
        });

        // generate the highlight layers that will be shaded in when populated with data filters
        // set up temporary empty filters that will show nothing
        visualizationColors.forEach((color, index) => {
            const layerName = `highlight_${type}_group_${index}`;
            mapRef.current.addLayer({
                "id": layerName,
                "type": 'fill',
                "source": type,
                'source-layer': source.layer,
                "paint": {
                    'fill-outline-color': 'rgba(0,0,0,0.3)',
                    'fill-color': color
                },
                "filter": ['in', source.filterKey, '']
            }, firstSymbolId(mapRef));

            // setup mouseover events
            mapRef.current.on('mousemove', layerName, mouseOverLayer.bind(this));
            mapRef.current.on('mouseleave', layerName, mouseExitLayer.bind(this));

            // save a reference to this layer
            sourceRef.highlights.push(layerName);
        });

        setMapLayers((prevLayers) => ({
            ...prevLayers,
            [type]: sourceRef
        }));
    };

    const showSource = (type) => {
        const layers = mapLayers[type];
        // check if we've already loaded the data layer
        if (!layers) {
            // we haven't loaded it yet, do that now
            loadSource(type);
            return;
        }

        // enable the base layer
        mapRef.current.setLayoutProperty(layers.base, 'visibility', 'visible');
        layers.highlights.forEach((highlight) => {
            // iterate through all the highlight layers and enable them
            mapRef.current.setLayoutProperty(highlight, 'visibility', 'visible');
        });
    };

    const prepareLayers = () => new Promise((resolve, reject) => {
        if (!mapReady) {
            // something went wrong, the map isn't ready yet
            reject(new Error('prepareLayers: map is not ready'));
            return;
        }

        const source = mapboxSources[scope];
        if (!source) {
            reject(new Error(`prepareLayers: no mapbox source for scope ${scope}`));
            return;
        }

        // hide all the other layers
        Object.keys(mapboxSources).forEach((type) => {
            if (type !== scope) {
                hideSource(type);
            }
        });

        showSource(scope);

        // check if we need to zoom in to show the layer
        if (source.minZoom) {
            const currentZoom = mapRef.current.getZoom();
            if (currentZoom < source.minZoom) {
                // we are zoomed too far out and won't be able to see the new map layer, zoom in
                // don't allow users to zoom further out than the min zoom
                mapRef.current.setMinZoom(source.minZoom);
            }
        }
        else {
            mapRef.current.setMinZoom(0);
        }

        const parentMap = mapRef.current;
        function renderResolver() {
            parentMap.off('render', renderResolver);
            resolve();
        }
        function loadResolver(e) {
            // Mapbox insists on emitting sourcedata events for many different source
            // loading stages, so we need to wait for the source to be loaded AND for
            // it to be affecting tiles (aka, it has moved onto the render stage)
            if (e.isSourceLoaded && e.tile) {
                // source has finished loading and is rendered (so we can start filtering
                // and querying)
                parentMap.off('sourcedata', loadResolver);
                parentMap.on('render', renderResolver);
            }
        }

        // if we're loading new data, we need to wait for the data to be ready
        mapRef.current.on('sourcedata', loadResolver);
    });

    const runMapOperationQueue = () => {
        Object.keys(mapQueueRef.current).forEach((key) => {
            const op = mapQueueRef.current[key];
            op.call(this);
        });
        mapQueueRef.current = {};
    };

    const prepareChangeListeners = () => {
        // detect visible entities whenever the map moves
        const parentMap = mapRef.current;
        const mapMovedCallback = () => {
            if (parentMap.loaded()) {
                parentMap.off('render', mapMovedCallback);
                MapBroadcaster.emit('mapMoved');
            }
        };

        // we need to hold a reference to the callback in order to remove the listener when
        // the component unmounts
        renderRef.current = () => {
            mapRef?.current?.map?.current?.on('render', mapMovedCallback);
        };
        mapRef?.current?.map?.current?.on('moveend', renderRef.current);
        // but also do it when the map resizes, since the view will be different
        mapRef?.current?.map?.current?.on('resize', renderRef.current);
    };

    const prepareMap = () => {
        prepareLayers()
            .then(() => {
                // we depend on the state shapes to process the state fills, so the operation
                // queue must wait for the state shapes to load first
                runMapOperationQueue();
                if (!stateProfile) {
                    prepareChangeListeners();
                }

                // notify any listeners that the map is ready
                MapBroadcaster.emit('mapReady');
            })
            .catch((err) => console.error(err));
    };

    const measureMap = (forced = false) => {
        // determine which entities (state, counties, etc. based on current scope) are in view
        // use Mapbox SDK to determine the currently rendered shapes in the base layer

        const mapLoaded = mapRef.current.loaded();
        // wait for the map to load before continuing
        if (!mapLoaded) {
            window.requestAnimationFrame(() => {
                measureMap();
            });
            return;
        }

        // TODO: investigate if we can useState instead of useRef for scopeRef
        const entities = mapRef.current.queryRenderedFeatures({
            layers: [`base_${scopeRef.current}`]
        });

        const source = mapboxSources[scopeRef.current];
        const visibleEntities = entities.map((entity) => (
            entity.properties[source.filterKey]
        ));

        if (scopeRef.current === 'country') {
            // prepend USA to account for prohibited country codes
            const filteredArray = visibleEntities.filter(
                (value) => prohibitedCountryCodes?.includes(value)
            );

            if (filteredArray?.length > 0) {
                visibleEntities.push('USA');
            }
        }

        // remove the duplicates values and pass them to the parent, remove null values also
        const uniqueEntities = uniq(visibleEntities).filter((n) => n);

        MapBroadcaster.emit('mapMeasureDone', uniqueEntities, forced);
    };

    const prepareBroadcastReceivers = () => {
        const listenerRef = MapBroadcaster.on('measureMap', measureMap);
        broadcastRef.current.push(listenerRef);
    };

    const removeChangeListeners = () => {
        // remove the render callbacks
        if (mapRef.current) {
            mapRef.current.off('moveend', renderRef.current);
            mapRef.current.off('resize', renderRef.current);
        }
    };

    const queueMapOperation = (name, operation) => {
        mapQueueRef.current[name] = operation;
    };

    const setCenterFromMapTiles = (value, filterKey, lat, long) => {
        const entities = mapRef.current.queryRenderedFeatures({
            layers: [`base_${scope}`]
        });

        const found = entities.find((element) => element.properties[filterKey] === value);
        if (found) {
            const coords = [parseFloat(found.properties[long]), parseFloat(found.properties[lat])];
            const isEqual = coords.every((v, index) => v === center[index]);

            if (!isEqual) {
                setCenter([parseFloat(found.properties[long]), parseFloat(found.properties[lat])]);
                removeChangeListeners();
            }
        }
    };

    const reCenterMap = () => {
        if (
            mapReady &&
            singleLocationSelected &&
            Object.keys(singleLocationSelected).length > 0 &&
            (scope === "county" || scope === "congressionalDistrict")
        ) {
            let value;
            let filterKey;
            let lat = "INTPTLAT";
            let long = "INTPTLON";
            const district = singleLocationSelected.district_original ||
                singleLocationSelected.district_current;

            if (
                scope === "congressionalDistrict" &&
                district && stateFIPSByAbbreviation[singleLocationSelected?.state]
            ) {
                filterKey = "GEOID20";
                lat += "20";
                long += "20";
                value = `${stateFIPSByAbbreviation[singleLocationSelected.state]}${district}`;
                setCenterFromMapTiles(value, filterKey, lat, long);
            }
            else if (
                scope === "county" &&
                stateFIPSByAbbreviation[singleLocationSelected?.state?.toUpperCase()] &&
                singleLocationSelected?.county
            ) {
                filterKey = "GEOID";
                value = `${
                    stateFIPSByAbbreviation[singleLocationSelected.state.toUpperCase()]
                }${
                    singleLocationSelected.county
                }`;
                setCenterFromMapTiles(value, filterKey, lat, long);
            }
        }
    };

    const displayData = () => {
        // don't do anything if the map has not yet loaded
        if (!mapReady) {
            // add to the map operation queue
            queueMapOperation('displayData', displayData);
            return;
        }

        const source = mapboxSources[scope];

        // calculate the range of data
        const scale = calculateRange(data.values);
        // prepare a set of blank (false) filters
        const filterValues = visualizationColors.map(() => (
            []
        ));
        data.locations.forEach((location, index) => {
            let value = data.values[index];
            if (isNaN(value)) value = 0;
            // determine the group index
            const group = scale.scale(value);
            // add it to the filter list
            filterValues[group].push(location);
        });

        // generate Mapbox filters from the values
        filterValues.forEach((valueSet, index) => {
            const layerName = `highlight_${scope}_group_${index}`;
            // by default set up the filter to not include anything
            let filter = ['in', source.filterKey, ''];
            if (valueSet.length > 0) {
                // if there are locations that are displayable, include those in the filter
                filter = ['in', source.filterKey].concat(valueSet);
            }
            mapRef.current.setFilter(layerName, filter);
        });

        reCenterMap();
        setSpendingScale(scale);
    };

    /**
     * tooltipDescription
     * - description for tooltip based on page and toggle
     * @returns {string}
     */
    const tooltipDescription = () => {
        // state page
        if (stateProfile) return 'Obligations';
        // per capita toggle
        return (mapLegendToggle === 'totalSpending' ? 'Obligations' : 'Per Capita');
    };

    const tooltipFunc = () => {
        const newSelectedItem = { ...selectedItem };

        if (scope === "country" && newSelectedItem.label === "United States") {
            newSelectedItem.label = `${newSelectedItem.label} and Territories`;
        }

        if (showHover) {
            return (
                <TooltipComponent
                    description={tooltipDescription()}
                    {...newSelectedItem} />
            );
        }
        return null;
    };

    const legend = () => {
        if (stateProfile) return null; // no legend for state profile pages
        return (
            <MapLegend
                segments={spendingScale.segments}
                units={spendingScale.units}
                mapLegendToggleData={mapLegendToggleData}
                updateMapLegendToggle={updateMapLegendToggle}
                mapLegendToggle={mapLegendToggle}
                scope={scope} />
        );
    };

    const filtersFunc = () => {
        let mapFilters = cloneDeep(filters);
        let active = cloneDeep(activeFilters);

        if (!mapFilters || !activeFilters) return null;

        const awardTypeFiltersArray = awardTypeFilters?.map((filter) => filter.internal)
            .filter((filter) => filter !== 'all')
            .filter((filter) => filter !== 'loans');

        if (awardTypeFiltersArray?.includes(activeFilters.awardType)) {
            mapFilters.spendingType.options.pop();
        }

        if (activeFilters?.territory === 'country') {
            mapFilters = Object.assign({}, {
                territory: mapFilters.territory,
                amountType: { ...mapFilters.amountType, enabled: false }
            });

            active = Object.assign({}, { ...active, amountType: 'totalSpending' });
        }
        else if (amountTypeEnabled === false) {
            mapFilters = Object.assign({}, { territory: mapFilters.territory });
        }
        else {
            mapFilters = Object.assign({}, {
                territory: mapFilters.territory,
                amountType: { ...mapFilters.amountType, enabled: true }
            });
        }

        return (
            <AdvancedSearchMapFilters
                filters={mapFilters}
                activeFilters={active}
                isOpen={isFiltersOpen} />
        );
    };

    useEffect(() => {
        const cleanUpRef = Array.isArray(broadcastRef.current) ?
            [...broadcastRef.current] :
            [];
        displayData();
        if (!stateProfile) {
            prepareBroadcastReceivers();
        }
        return () => {
            // remove any broadcast listeners
            removeChangeListeners();
            cleanUpRef.forEach((listenerRef) => {
                MapBroadcaster.off(listenerRef.event, listenerRef.id);
            });
        };
        // run once on mount/unmount only; displayData, stateProfile, prepareBroadcastReceivers,
        // and removeChangeListeners are recreated every render, so including them here would
        // re-run this effect (and its setState calls) on every render, causing an infinite loop
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, []);

    useEffect(() => {
        if (scopeRef.current !== scope) {
            queueMapOperation('displayData', displayData);
            prepareMap();
            scopeRef.current = scope;
        }
        else {
            displayData();
        }
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, [renderHash, data]);

    useEffect(() => {
        if (mapReady) {
            prepareMap();
        }
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, [mapReady]);

    useEffect(() => {
        // Only update if centerProp actually changed
        if (centerProp &&
            (centerProp[0] !== center[0] || centerProp[1] !== center[1])) {
            setCenter(centerProp);
        }
    }, [centerProp, center]);

    return (
        <div className="map-container">
            {
                GlobalConstants.MAPBOX_TOKEN && (
                    <MapBox
                        setMapReady={setMapReady}
                        center={center}
                        mapType={scope}
                        stateInfo={stateInfo}
                        stateProfile={stateProfile}
                        ref={mapRef}
                        singleLocationSelected={singleLocationSelected} />
                )
            }
            <MapFiltersToggle
                isFiltersOpen={isFiltersOpen}
                setIsFiltersOpen={setIsFiltersOpen} />
            {filtersFunc()}
            {legend()}
            {tooltipFunc()}
            {children}
        </div>
    );
};

MapWrapper.propTypes = propTypes;
export default connect((state) => ({
    isMapLoaded: state.searchView.mapHasLoaded
}),
(dispatch) => ({
    onMapLoaded: (bool) => dispatch(setMapHasLoaded(bool))
}))(MapWrapper);
