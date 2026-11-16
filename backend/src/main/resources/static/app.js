/**
 * SR University Smart Route Platform
 * Google Maps Platform + AI Traffic Recommendation Engine
 */

// Core Constants
const SRU_DEFAULT_COORDS = { lat: 18.090293, lng: 79.469111 };
const SRU_DEFAULT_ADDRESS = "SR University, Ananthasagar, Hasanparthy, Hanamkonda, Telangana, India";

// Global State
let gmapsApiKey = "";
let isGoogleMapsLoaded = false;
let googleMap = null;
let googleTrafficLayer = null;
let googleDirectionsRenderer = null;
let googleDirectionsService = null;
let googlePlacesService = null;
let googleAutocomplete = null;
let googleMarkers = [];
let googlePolylines = [];
let googleRouteLibraryReady = false;

// Fallback Leaflet Map (If Google API Key is not yet configured by user)
let leafletMap = null;
let leafletActivePolyline = null;
let leafletAltPolylines = [];
let leafletPillMarkers = [];
let leafletOriginMarker = null;
let leafletDestMarker = null;
let leafletTileRoad = null;
let leafletTileSat = null;
let leafletTrafficTileRoad = null;
let isSatelliteMode = false;
let isTrafficLayerActive = true;

// Application Commute State
let currentOrigin = SRU_DEFAULT_ADDRESS;
let currentOriginCoords = { lat: SRU_DEFAULT_COORDS.lat, lng: SRU_DEFAULT_COORDS.lng };
let currentOriginPlaceId = null;
let currentDestination = "Kazipet Railway Stadium";
let currentDestinationCoords = { lat: 17.981880, lng: 79.522240 };
let currentDestinationPlaceId = null;
let currentTravelMode = 'DRIVE'; // DRIVE, TWO_WHEELER, TRANSIT, WALK, BICYCLE
let currentRoutes = [];
let selectedRouteId = null;
let lastRefreshedRouteData = null;
let periodicRefreshTimer = null;
let avoidTolls = false;
let avoidHighways = false;
let avoidFerries = false;
let currentRoutePreference = 'FASTEST';

// Internal Turn-by-Turn Navigation State
let isNavigating = false;
let activeNavigationRoute = null;
let navigationSteps = [];
let currentStepIndex = 0;
let geolocationWatchId = null;
let currentGpsPosition = null;
let navVehicleMarker = null;
let navLeafletVehicleMarker = null;
let offRouteTriggered = false;

// Route Navigation Playback & Simulation State
let isRouteSimActive = false;
let routeSimTimer = null;
let routeSimSpeedMultiplier = 1;
let routeSimCurrentCoordIndex = 0;
let routeSimDenseCoordinates = [];
let routeSimHeading = 0;

// Live Traffic & Heatmap Dedicated State
let liveTrafficGoogleMap = null;
let liveTrafficLayer = null;
let liveTrafficLeafletMap = null;
let liveTrafficLeafletTileRoad = null;
let liveTrafficLeafletTrafficLayer = null;
let isLiveTrafficLayerOn = true;
let liveTrafficMode = 'LIVE'; // 'LIVE' (Google TrafficLayer) or 'HISTORICAL' (AI Heatmap)
let liveTrafficHistoricalCircles = [];
let liveTrafficRefreshTimer = null;
const TRAFFIC_REFRESH_INTERVAL_MS = 60000;
let lastTrafficRefreshTime = new Date();
let previousRouteDelayMins = null;

// Helper to validate official Google Cloud API key format
function isLikelyGoogleApiKey(key) {
    if (!key || typeof key !== 'string') return false;
    const clean = key.trim();
    return clean.startsWith('AIza') && clean.length >= 35 && clean.length <= 45;
}

// Global Google Maps authentication failure handler
window.gm_authFailure = function () {
    console.warn("[GoogleMaps] Google Maps authentication failed. The provided API key is invalid or unauthorized.");
    isGoogleMapsLoaded = false;
    googleMap = null;
    googleTrafficMap = null;
    
    // Remove broken Google maps DOM elements from container
    const container = document.getElementById('google-map-viewport');
    if (container) {
        container.innerHTML = "";
    }
    const trafficContainer = document.getElementById('google-traffic-viewport');
    if (trafficContainer) {
        trafficContainer.innerHTML = "";
    }

    updateApiKeyBadge(false, "Invalid Key (Fallback to Leaflet)");
    
    // Seamlessly re-initialize Leaflet map so user experience never breaks
    initLeafletGoogleStyledMap();
    if (leafletMap) {
        setTimeout(() => leafletMap.invalidateSize(), 200);
    }
    calculateAndDisplayRoutes();
};

// Initialize on DOM Ready
document.addEventListener("DOMContentLoaded", async () => {
    // Check localStorage first for persisted Google Maps API Key
    const localKey = localStorage.getItem('sraap_gmaps_api_key');
    if (localKey && isLikelyGoogleApiKey(localKey)) {
        gmapsApiKey = localKey.trim();
        updateApiKeyBadge(true);
        loadGoogleMapsJavaScriptApi(gmapsApiKey);
    } else {
        if (localKey && !isLikelyGoogleApiKey(localKey)) {
            console.warn("[GoogleMaps] Clearing invalid key format from localStorage:", localKey);
            localStorage.removeItem('sraap_gmaps_api_key');
        }
        await fetchMapsConfiguration();
    }

    await fetchStakeholderProfile();
    initApplicationMaps();
    initOriginAutocomplete();
    initDestinationAutocomplete();
    fetchUserSavedPlaces();
    fetchRecentSearches();
    fetchCommuteHistory();
    if (typeof updateLiveTrafficStatusPanel === "function") {
        updateLiveTrafficStatusPanel();
    }

    // Start 2-minute periodic refresh timer
    periodicRefreshTimer = setInterval(() => {
        refreshCommuteRoutesPeriodically();
    }, 120000);

    // Tab switch listeners to refresh map viewport
    document.querySelectorAll('button[data-bs-toggle="tab"]').forEach(tab => {
        tab.addEventListener('shown.bs.tab', (e) => {
            handleTabSwitch(e.target.id);
        });
    });
});

// 1. Fetch Google Maps API Key & Configurations from Backend
async function fetchMapsConfiguration() {
    try {
        const res = await fetch('/api/config/maps');
        if (res.ok) {
            const data = await res.json();
            if (data.apiKey && data.apiKeyConfigured && isLikelyGoogleApiKey(data.apiKey)) {
                gmapsApiKey = data.apiKey;
                updateApiKeyBadge(true);
                loadGoogleMapsJavaScriptApi(gmapsApiKey);
            } else {
                updateApiKeyBadge(false);
            }
        }
    } catch (e) {
        console.warn("[Config] Maps config fetch fallback:", e);
    }
}

function updateApiKeyBadge(isConfigured, customText = null) {
    const btnText = document.getElementById('api-status-btn-text');
    if (btnText) {
        if (isConfigured) {
            btnText.innerHTML = '<i class="fa-solid fa-circle-check text-success me-1"></i> Google Maps Active';
        } else if (customText) {
            btnText.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-warning me-1"></i> ${customText}`;
        } else {
            btnText.innerHTML = '<i class="fa-solid fa-layer-group text-info me-1"></i> OpenStreetMap (Active)';
        }
    }
}

// Dynamically load official Google Maps JavaScript API
function loadGoogleMapsJavaScriptApi(key) {
    if (!key || !isLikelyGoogleApiKey(key)) {
        console.warn("[GoogleMaps] Skipping Google Maps script injection: key format does not match Google Cloud API Key standard ('AIzaSy...').");
        isGoogleMapsLoaded = false;
        updateApiKeyBadge(false, "Invalid Key Format");
        return;
    }
    if (window.google && window.google.maps) {
        isGoogleMapsLoaded = true;
        initOfficialGoogleMap();
        if (document.getElementById('traffic-pane') && document.getElementById('traffic-pane').classList.contains('active')) {
            initGoogleLiveTrafficMap();
        }
        return;
    }
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key.trim())}&libraries=places,geometry,routes&v=weekly&callback=onGoogleMapsApiLoaded`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
        console.warn("[GoogleMaps] Failed to load official Google Maps script. Maintaining interactive Leaflet canvas.");
        isGoogleMapsLoaded = false;
        updateApiKeyBadge(false);
    };
    window.onGoogleMapsApiLoaded = () => {
        isGoogleMapsLoaded = true;
        initOfficialGoogleMap();
        initGooglePlacesAutocomplete();
        if (document.getElementById('traffic-pane') && document.getElementById('traffic-pane').classList.contains('active')) {
            initGoogleLiveTrafficMap();
        }
    };
    document.head.appendChild(script);
}

// 2. Initialize Map Viewport (Official Google Maps or Styled Leaflet with Google Tiles)
function initApplicationMaps() {
    if (isGoogleMapsLoaded && window.google && window.google.maps) {
        initOfficialGoogleMap();
    } else {
        initLeafletGoogleStyledMap();
    }
    // Calculate initial commute routes
    calculateAndDisplayRoutes();
}

function initOfficialGoogleMap() {
    const container = document.getElementById('google-map-viewport');
    if (!container) return;

    // Clear any previous Leaflet instances
    if (leafletMap) {
        leafletMap.remove();
        leafletMap = null;
    }

    googleMap = new google.maps.Map(container, {
        center: currentOriginCoords,
        zoom: 12,
        mapTypeId: isSatelliteMode ? 'hybrid' : 'roadmap',
        disableDefaultUI: false,
        zoomControl: true,
        streetViewControl: false,
        fullscreenControl: false,
        mapTypeControl: false,
        styles: [
            { featureType: "poi.business", stylers: [{ visibility: "simplified" }] }
        ]
    });

    googleTrafficLayer = new google.maps.TrafficLayer();
    if (isTrafficLayerActive) {
        googleTrafficLayer.setMap(googleMap);
    }

    prefetchGoogleRoutesLibrary();

    // Add SR University Campus Origin Marker
    new google.maps.Marker({
        position: currentOriginCoords,
        map: googleMap,
        title: "SR University Campus, Ananthasagar",
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: "#1a73e8",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3
        }
    });
}

function initLeafletGoogleStyledMap() {
    const container = document.getElementById('google-map-viewport');
    if (!container || leafletMap) return;

    leafletMap = L.map('google-map-viewport', {
        zoomControl: false
    }).setView([currentOriginCoords.lat, currentOriginCoords.lng], 12);

    L.control.zoom({ position: 'bottomright' }).addTo(leafletMap);

    // Official Google Maps Vector Road Tiles with High-DPI / Retina Crisp Rendering
    leafletTileRoad = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        maxNativeZoom: 19,
        detectRetina: true,
        updateWhenIdle: false,
        updateWhenZooming: true,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '&copy; Google Maps'
    }).addTo(leafletMap);

    // Official Google Maps Real-Time Traffic Overlay Layer (lyrs=m,traffic)
    leafletTrafficTileRoad = L.tileLayer('https://{s}.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        maxNativeZoom: 19,
        detectRetina: true,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        opacity: 0.90,
        zIndex: 2,
        attribution: 'Traffic &copy; Google Maps'
    });

    if (isTrafficLayerActive) {
        leafletTrafficTileRoad.addTo(leafletMap);
    }

    // Google Satellite Tiles with High-DPI support
    leafletTileSat = L.tileLayer('https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        maxNativeZoom: 19,
        detectRetina: true,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: 'Imagery &copy; Google'
    });

    // SR University Origin Marker
    const sruIcon = L.divIcon({
        className: 'sru-origin-marker',
        html: `
            <div style="background:#1a73e8; color:white; border-radius:50%; width:34px; height:34px; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 8px rgba(0,0,0,0.3); border:2.5px solid white;">
                <i class="fa-solid fa-building-columns" style="font-size:14px;"></i>
            </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
    });

    leafletOriginMarker = L.marker([currentOriginCoords.lat, currentOriginCoords.lng], { icon: sruIcon }).addTo(leafletMap)
        .bindPopup("<div style='font-family:Inter;'><b>SR University Campus</b><br>Ananthasagar (NH 563), Hanamkonda<br><small style='color:#1a73e8;'>Fixed Origin Point</small></div>");
}

// 3. Calculate and Recommend Routes
async function calculateAndDisplayRoutes(isBackgroundRefresh = false) {
    const origInput = document.getElementById('gmaps-origin-input');
    const destInput = document.getElementById('gmaps-dest-input');

    if (origInput && origInput.value.trim()) {
        currentOrigin = origInput.value.trim();
    }
    const destination = destInput ? destInput.value.trim() : currentDestination;

    if (!destination) return;
    currentDestination = destination;

    if (isGoogleMapsLoaded && window.google && window.google.maps) {
        try {
            const clientRouteSuccess = await calculateClientGoogleRoutes(destination, isBackgroundRefresh);
            if (clientRouteSuccess) return;
        } catch (clientErr) {
            console.warn("[Google Routes Library] Falling back to backend Routes API:", clientErr);
        }
    }

    const requestPayload = {
        origin: currentOrigin,
        originLat: currentOriginCoords.lat,
        originLng: currentOriginCoords.lng,
        originPlaceId: currentOriginPlaceId,
        destination: currentDestination,
        destinationLat: currentDestinationCoords ? currentDestinationCoords.lat : null,
        destinationLng: currentDestinationCoords ? currentDestinationCoords.lng : null,
        destinationPlaceId: currentDestinationPlaceId,
        hourOfDay: new Date().getHours(),
        avoidTolls: avoidTolls,
        avoidHighways: avoidHighways,
        avoidFerries: avoidFerries,
        routePreference: currentRoutePreference,
        travelMode: currentTravelMode
    };

    try {
        const res = await fetch('/api/routes/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestPayload)
        });

        if (res.ok) {
            const routes = await res.json();
            handleRoutesResponse(routes, isBackgroundRefresh);
        }
    } catch (e) {
        console.error("[RouteCalc] Error calculating routes:", e);
    }
}

// Client-side Google Routes Library (Modern Route.computeRoutes with fallback to DirectionsService)
async function calculateClientGoogleRoutes(destination, isBackgroundRefresh) {
    if (!window.google || !window.google.maps) return false;

    // Build origin & destination specifications
    let originSpec = currentOriginCoords;
    if (currentOriginPlaceId && !currentOriginPlaceId.startsWith("fallback_") && !currentOriginPlaceId.startsWith("osm_")) {
        originSpec = { placeId: currentOriginPlaceId };
    } else if (currentOrigin) {
        originSpec = currentOrigin;
    }

    let destSpec = destination;
    if (currentDestinationPlaceId && !currentDestinationPlaceId.startsWith("fallback_") && !currentDestinationPlaceId.startsWith("osm_")) {
        destSpec = { placeId: currentDestinationPlaceId };
    } else if (currentDestinationCoords) {
        destSpec = currentDestinationCoords;
    }

    // Try modern Google Maps Routes Library first (Route.computeRoutes)
    try {
        if (typeof google.maps.importLibrary === "function") {
            const routesLib = await google.maps.importLibrary("routes");
            if (routesLib && routesLib.Route && typeof routesLib.Route.computeRoutes === "function") {
                console.log("[Google Routes Library] Calling Route.computeRoutes for real road alternative paths...");

                const routeRequest = {
                    origin: originSpec,
                    destination: destSpec,
                    travelMode: currentTravelMode === 'TRANSIT' ? 'TRANSIT' : (currentTravelMode === 'WALK' ? 'WALK' : (currentTravelMode === 'BICYCLE' ? 'BICYCLE' : 'DRIVING')),
                    routingPreference: "TRAFFIC_AWARE",
                    computeAlternativeRoutes: true,
                    fields: [
                        "path",
                        "viewport",
                        "routeLabels",
                        "distanceMeters",
                        "duration",
                        "legs",
                        "localizedValues",
                        "travelAdvisory"
                    ]
                };

                const result = await routesLib.Route.computeRoutes(routeRequest);
                if (result && result.routes && result.routes.length > 0) {
                    console.log(`[Google Routes Library] Success! Received ${result.routes.length} routes with full road geometry.`);
                    result.routes.forEach((r, idx) => {
                        const ptsCount = r.path ? r.path.length : (r.overview_path ? r.overview_path.length : 0);
                        console.log(`[Google Route ${idx}] Labels:`, r.routeLabels, `Distance: ${r.distanceMeters || (r.legs && r.legs[0] && r.legs[0].distance ? r.legs[0].distance.value : 0)}m, Points: ${ptsCount}`);
                    });

                    const parsedRoutes = parseGoogleRoutesLibraryResult(result);
                    if (parsedRoutes && parsedRoutes.length > 0) {
                        handleRoutesResponse(parsedRoutes, isBackgroundRefresh);
                        return true;
                    }
                }
            }
        }
    } catch (routeLibErr) {
        console.warn("[Google Routes Library] Route.computeRoutes attempt returned:", routeLibErr.message || routeLibErr);
    }

    // Fallback to Google Maps DirectionsService
    if (googleDirectionsService || (window.google.maps.DirectionsService)) {
        if (!googleDirectionsService) googleDirectionsService = new google.maps.DirectionsService();
        return await calculateClientGoogleDirections(destination, isBackgroundRefresh);
    }

    return false;
}

function parseGoogleRoutesLibraryResult(result) {
    const list = [];
    const baseId = 7000;
    const routes = result.routes || [];

    routes.forEach((r, idx) => {
        const leg = (r.legs && r.legs.length > 0) ? r.legs[0] : null;
        const distKm = r.distanceMeters ? (r.distanceMeters / 1000.0) : (leg && leg.distance ? leg.distance.value / 1000.0 : 16.0);

        let durationMins = 25.0;
        if (typeof r.duration === 'string') {
            const num = parseInt(r.duration.replace('s', ''), 10);
            if (!isNaN(num)) durationMins = num / 60.0;
        } else if (typeof r.duration === 'number') {
            durationMins = r.duration / 60.0;
        } else if (leg && leg.duration) {
            durationMins = leg.duration.value / 60.0;
        }

        let trafficMins = durationMins;
        if (r.travelAdvisory && r.travelAdvisory.duration) {
            const trafSec = parseInt(String(r.travelAdvisory.duration).replace('s', ''), 10);
            if (!isNaN(trafSec)) trafficMins = trafSec / 60.0;
        }

        const delay = Math.max(0, trafficMins - durationMins);

        // Extract road points directly from route.path
        const waypoints = [];
        if (r.path && Array.isArray(r.path)) {
            r.path.forEach(pt => {
                const lat = typeof pt.lat === 'function' ? pt.lat() : Number(pt.lat);
                const lng = typeof pt.lng === 'function' ? pt.lng() : Number(pt.lng);
                if (!isNaN(lat) && !isNaN(lng)) waypoints.push([lat, lng]);
            });
        }

        const summary = (leg && leg.end_address) ? `Corridor via ${leg.end_address.split(',')[0]}` : (idx === 0 ? "NH 563 / Karimnagar Highway" : `Alternative Route ${idx + 1}`);
        const etaDate = new Date(Date.now() + Math.round(trafficMins) * 60000);
        const etaStr = etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        let trafficLevel = "LOW";
        if (delay > 8) trafficLevel = "HEAVY";
        else if (delay > 3) trafficLevel = "MODERATE";

        list.push({
            routeId: baseId + idx,
            routeName: idx === 0 ? `Primary via ${summary}` : `Alternative via ${summary}`,
            source: currentOrigin,
            destination: currentDestination,
            distanceKm: Math.round(distKm * 10) / 10,
            normalTimeMins: Math.round(durationMins * 10) / 10,
            estimatedTimeMins: Math.round(trafficMins * 10) / 10,
            delayMins: Math.round(delay * 10) / 10,
            trafficLevel: trafficLevel,
            congestionPercent: Math.min(95, Math.max(15, (delay / Math.max(1, durationMins)) * 100 + 15)),
            primaryRoad: summary,
            waypointsJson: JSON.stringify(waypoints),
            encodedPolyline: "",
            navigationUrl: "",
            safetyStatus: "Live Google Traffic Protected",
            dataSourceType: "REAL_GOOGLE_ROUTES_LIBRARY",
            tollInfo: "Standard Road Network",
            majorRoads: [summary],
            eta: etaStr,
            isRecommended: idx === 0,
            recommendationReason: idx === 0
                ? `Fastest route via ${summary} with real-time Google road network & traffic tracking.`
                : `Alternative option via ${summary} (+${Math.round(delay + (idx * 2))} min).`,
            routeScore: 98 - (idx * 6),
            navigationSteps: []
        });
    });

    return list;
}

// Client-side Google DirectionsService with full road geometry, alternatives, and steps
function calculateClientGoogleDirections(destination, isBackgroundRefresh) {
    return new Promise((resolve) => {
        let originSpec = currentOriginCoords;
        if (currentOriginPlaceId && !currentOriginPlaceId.startsWith("fallback_") && !currentOriginPlaceId.startsWith("osm_")) {
            originSpec = { placeId: currentOriginPlaceId };
        } else if (currentOrigin) {
            originSpec = currentOrigin;
        }

        let destSpec = destination;
        if (currentDestinationPlaceId && !currentDestinationPlaceId.startsWith("fallback_") && !currentDestinationPlaceId.startsWith("osm_")) {
            destSpec = { placeId: currentDestinationPlaceId };
        } else if (currentDestinationCoords) {
            destSpec = currentDestinationCoords;
        }

        let gTravelMode = google.maps.TravelMode.DRIVING;
        if (currentTravelMode === 'BICYCLE') gTravelMode = google.maps.TravelMode.BICYCLING;
        else if (currentTravelMode === 'TRANSIT') gTravelMode = google.maps.TravelMode.TRANSIT;
        else if (currentTravelMode === 'WALK') gTravelMode = google.maps.TravelMode.WALKING;

        const dirRequest = {
            origin: originSpec,
            destination: destSpec,
            travelMode: gTravelMode,
            provideRouteAlternatives: true,
            avoidHighways: avoidHighways,
            avoidTolls: avoidTolls,
            avoidFerries: avoidFerries,
            drivingOptions: {
                departureTime: new Date(),
                trafficModel: google.maps.TrafficModel.BEST_GUESS
            }
        };

        googleDirectionsService.route(dirRequest, (response, status) => {
            if (status === google.maps.DirectionsStatus.OK && response && response.routes && response.routes.length > 0) {
                const formattedRoutes = parseClientGoogleDirectionsResponse(response);
                handleRoutesResponse(formattedRoutes, isBackgroundRefresh);
                resolve(true);
            } else {
                resolve(false);
            }
        });
    });
}

function parseClientGoogleDirectionsResponse(response) {
    const list = [];
    const baseId = 5000;

    response.routes.forEach((r, idx) => {
        const leg = r.legs && r.legs.length > 0 ? r.legs[0] : null;
        if (!leg) return;

        const distKm = leg.distance ? (leg.distance.value / 1000.0) : 15.0;
        const normTime = leg.duration ? (leg.duration.value / 60.0) : 20.0;
        const trafTime = leg.duration_in_traffic ? (leg.duration_in_traffic.value / 60.0) : normTime;
        const delay = Math.max(0, trafTime - normTime);

        // Extract dense coordinates directly from overview_path
        const waypoints = [];
        if (r.overview_path) {
            r.overview_path.forEach(pt => {
                waypoints.push([pt.lat(), pt.lng()]);
            });
        }

        // Extract real navigation turn steps
        const navSteps = [];
        if (leg.steps) {
            leg.steps.forEach(st => {
                navSteps.push({
                    instruction: st.instructions ? st.instructions.replace(/<[^>]*>?/gm, '') : 'Continue',
                    distanceMeters: st.distance ? st.distance.value : 500,
                    distanceText: st.distance ? st.distance.text : '500 m',
                    roadName: st.instructions ? (st.instructions.replace(/<[^>]*>?/gm, '').split('onto ')[1] || r.summary || 'Road') : 'Road',
                    icon: getManeuverIcon(st.maneuver),
                    nextPreview: 'Continue on route'
                });
            });
        }

        const summary = r.summary || (idx === 0 ? "Optimal Road Corridor" : "Alternative Route " + idx);
        const etaDate = new Date(Date.now() + Math.round(trafTime) * 60000);
        const etaStr = etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        let trafficLevel = "LOW";
        if (delay > 8) trafficLevel = "HEAVY";
        else if (delay > 3) trafficLevel = "MODERATE";

        list.push({
            routeId: baseId + idx,
            routeName: idx === 0 ? `Fastest via ${summary}` : `Via ${summary}`,
            source: leg.start_address || currentOrigin,
            destination: leg.end_address || currentDestination,
            distanceKm: Math.round(distKm * 10) / 10,
            normalTimeMins: Math.round(normTime * 10) / 10,
            estimatedTimeMins: Math.round(trafTime * 10) / 10,
            delayMins: Math.round(delay * 10) / 10,
            trafficLevel: trafficLevel,
            congestionPercent: Math.min(95, Math.max(15, (delay / Math.max(1, normTime)) * 100 + 15)),
            primaryRoad: summary,
            waypointsJson: JSON.stringify(waypoints),
            encodedPolyline: r.overview_polyline || "",
            navigationUrl: "",
            safetyStatus: "Live Google Traffic Protected",
            dataSourceType: "REAL_GOOGLE_DIRECTIONS",
            tollInfo: (r.warnings && r.warnings.some(w => w.toLowerCase().includes('toll'))) ? "Tolls on Route" : "No Tolls",
            majorRoads: [summary],
            eta: etaStr,
            isRecommended: idx === 0,
            recommendationReason: idx === 0
                ? `Fastest route via ${summary} with real-time Google road network & traffic tracking.`
                : `Alternative option via ${summary} (+${Math.round(delay + (idx * 2))} min).`,
            routeScore: 98 - (idx * 6),
            navigationSteps: navSteps
        });
    });

    return list;
}

function getManeuverIcon(maneuver) {
    if (!maneuver) return "fa-arrow-up";
    const m = maneuver.toLowerCase();
    if (m.includes("left")) return "fa-arrow-turn-left";
    if (m.includes("right")) return "fa-arrow-turn-right";
    if (m.includes("uturn")) return "fa-arrow-rotate-left";
    if (m.includes("ramp") || m.includes("fork")) return "fa-code-branch";
    return "fa-arrow-up";
}

function handleRoutesResponse(routes, isBackgroundRefresh) {
    if (!routes || routes.length === 0) return;

    // Check for periodic traffic shift update
    if (isBackgroundRefresh && lastRefreshedRouteData && lastRefreshedRouteData.length > 0) {
        const prevBest = lastRefreshedRouteData[0];
        const newBest = routes[0];
        if (newBest.routeId !== prevBest.routeId && newBest.estimatedTimeMins < prevBest.estimatedTimeMins - 2) {
            showTrafficUpdateNotification(newBest);
        }
    }

    // Geometry Guard:
    // Prefer routes with valid road geometry. Only accept routes where coordinates can be parsed.
    const validRoadRoutes = routes.filter(r => {
        const waypoints = parseRouteWaypoints(r);
        return waypoints && waypoints.length >= 2;
    });

    const activeRoutesList = validRoadRoutes.length > 0 ? validRoadRoutes : routes;

    lastRefreshedRouteData = activeRoutesList;
    currentRoutes = activeRoutesList;

    // Update last updated timestamp
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const badge = document.getElementById('last-refresh-time-text');
    if (badge) badge.innerText = `Updated: ${timeStr}`;

    // Render left panel route cards
    renderRouteCards(activeRoutesList);

    // Select recommended route
    if (!isBackgroundRefresh || !selectedRouteId) {
        if (activeRoutesList.length > 0) {
            selectRoute(activeRoutesList[0].routeId);
        }
    }

    // Synchronize Real-Time Traffic Status panel if available
    if (typeof updateLiveTrafficStatusPanel === "function") {
        updateLiveTrafficStatusPanel();
    }
}

// Render Google Maps Style Route Cards
function renderRouteCards(routes) {
    const container = document.getElementById('gmaps-route-list-container');
    const countLabel = document.getElementById('available-routes-count-label');
    if (!container) return;

    if (countLabel) {
        if (routes.length === 1) {
            countLabel.innerHTML = `1 Available Route <span class="badge bg-secondary ms-1" style="font-size:0.7rem; font-weight:normal;">No additional alternative routes available for this trip</span>`;
        } else {
            countLabel.innerText = `${routes.length} Available Routes`;
        }
    }

    container.innerHTML = '';

    routes.forEach((r, idx) => {
        const isSelected = selectedRouteId ? (String(r.routeId) === String(selectedRouteId)) : (idx === 0);

        // Calculate mode-specific travel duration
        let travelDuration = Math.round(r.estimatedTimeMins);
        if (currentTravelMode === 'TWO_WHEELER') {
            travelDuration = Math.max(1, Math.round(r.estimatedTimeMins > 8 ? r.estimatedTimeMins - 1 : r.estimatedTimeMins));
        } else if (currentTravelMode === 'TRANSIT') {
            travelDuration = Math.round(r.estimatedTimeMins * 2.5);
        } else if (currentTravelMode === 'WALK') {
            travelDuration = Math.round(r.distanceKm * 12);
        } else if (currentTravelMode === 'BICYCLE') {
            travelDuration = Math.round(r.distanceKm * 3.8);
        }
        const modeTimeStr = formatDuration(travelDuration);

        let timeColorClass = 'gmaps-time-green';
        if (r.trafficLevel === 'MODERATE' || r.delayMins > 2.0) timeColorClass = 'gmaps-time-orange';
        if (r.trafficLevel === 'HEAVY' || r.trafficLevel === 'CRITICAL' || r.delayMins > 8.0) timeColorClass = 'gmaps-time-red';

        // Google Maps style clean road name without repetitive "via"
        let displayRoad = r.primaryRoad || r.routeName || 'Direct Route';
        displayRoad = displayRoad.replace(/^(Primary Route|Alternative Route \d+)\s+via\s+/i, '')
                                 .replace(/^via\s+/i, '')
                                 .trim();

        // Google Maps style traffic subtitle
        let trafficSubtitle = "Fastest route, lighter traffic than usual";
        if (idx === 0) {
            if (currentTravelMode === 'DRIVE') {
                trafficSubtitle = "Best route, lighter traffic than usual";
            } else if (currentTravelMode === 'TWO_WHEELER') {
                trafficSubtitle = "Fastest route, lighter traffic than usual";
            }
            if (r.delayMins > 5.0) {
                trafficSubtitle = "Heavier traffic than usual";
            }
        } else {
            trafficSubtitle = (r.trafficLevel === 'MODERATE' || r.trafficLevel === 'HEAVY') 
                ? "Some traffic, as usual" 
                : "";
        }

        const card = document.createElement('div');
        card.className = `gmaps-route-card-v2 ${isSelected ? 'selected' : ''}`;
        card.id = `route-card-${r.routeId}`;
        card.onclick = () => selectRoute(r.routeId);

        card.innerHTML = `
            <div class="gmaps-v2-main-row">
                <div class="gmaps-v2-icon">
                    <i class="fa-solid ${getTravelModeIcon(currentTravelMode)}"></i>
                </div>
                <div class="gmaps-v2-content">
                    <div class="gmaps-v2-road">
                        via ${displayRoad}
                    </div>
                    ${trafficSubtitle ? `<div class="gmaps-v2-sub">${trafficSubtitle}</div>` : ''}
                    <div class="gmaps-v2-links">
                        <span class="gmaps-v2-link" onclick="event.stopPropagation(); startNavigationForRoute('${r.routeId}')">Details</span>
                        <span class="gmaps-v2-dot">&bull;</span>
                        <span class="gmaps-v2-link" onclick="event.stopPropagation(); selectRoute('${r.routeId}')">Preview</span>
                        <span class="gmaps-v2-dot">&bull;</span>
                        <span class="gmaps-v2-link text-primary fw-semibold" onclick="event.stopPropagation(); openAppComparisonModal('${r.routeId}')"><i class="fa-solid fa-route me-1"></i>Travel Ways</span>
                    </div>
                </div>
                <div class="gmaps-v2-stats">
                    <div class="gmaps-v2-time ${timeColorClass}">${modeTimeStr}</div>
                    <div class="gmaps-v2-dist">${r.distanceKm} km</div>
                </div>
            </div>
        `;
        container.appendChild(card);
    });

    // Update Travel Mode Selector durations
    if (routes.length > 0) {
        const top = routes[0];
        const carTime = document.getElementById('mode-car-time');
        const bikeTime = document.getElementById('mode-bike-time');
        const transitTime = document.getElementById('mode-transit-time');
        if (carTime) carTime.innerText = `${Math.round(top.estimatedTimeMins)} min`;
        if (bikeTime) {
            const bVal = Math.max(1, Math.round(top.estimatedTimeMins > 8 ? top.estimatedTimeMins - 1 : top.estimatedTimeMins));
            bikeTime.innerText = `${bVal} min`;
        }
        if (transitTime) {
            transitTime.innerText = formatDuration(Math.round(top.estimatedTimeMins * 2.5));
        }

        // Update AI Recommendation footer card
        const aiTitle = document.getElementById('ai-recommendation-title');
        const aiText = document.getElementById('ai-recommendation-text');
        if (aiTitle) aiTitle.innerText = `AI Recommendation: ${top.routeName}`;
        if (aiText) aiText.innerText = `${top.recommendationReason} (Predicted Commute: ${top.estimatedTimeMins} mins | Safety Score: 94/100).`;
    }
}

function startNavigationForRoute(routeId) {
    const route = currentRoutes.find(r => String(r.routeId) === String(routeId)) || currentRoutes[0];
    startInternalNavigation(route);
}

// Select Route, Highlight Polyline and Center Map
function selectRoute(routeId) {
    selectedRouteId = routeId;

    // Highlight route card
    document.querySelectorAll('.gmaps-route-card').forEach(c => c.classList.remove('selected'));
    const activeCard = document.getElementById(`route-card-${routeId}`);
    if (activeCard) activeCard.classList.add('selected');

    const route = currentRoutes.find(r => String(r.routeId) === String(routeId));
    if (!route) return;

    // Update active route header & summary information
    const navRoad = document.getElementById('nav-active-road-name');
    if (navRoad) navRoad.innerText = route.primaryRoad || route.routeName;

    const navTime = document.getElementById('nav-remaining-time');
    const navDist = document.getElementById('nav-remaining-dist');
    const navEta = document.getElementById('nav-eta-time');
    if (navTime) navTime.innerText = `${Math.round(route.estimatedTimeMins)} min`;
    if (navDist) navDist.innerText = `${route.distanceKm} km`;
    if (navEta) navEta.innerText = `ETA ${route.eta || '--'}`;

    // Update AI recommendation footer card for selected route
    const aiTitle = document.getElementById('ai-recommendation-title');
    const aiText = document.getElementById('ai-recommendation-text');
    if (aiTitle) aiTitle.innerText = `Selected Route: ${route.routeName}`;
    if (aiText) aiText.innerText = `${route.recommendationReason || 'Optimal route with real road geometry.'} (${Math.round(route.estimatedTimeMins)} min | ${route.distanceKm} km | Safety Score: ${route.routeScore || 92}/100)`;

    if (isGoogleMapsLoaded && googleMap) {
        drawGoogleRoutesOnMap(route);
    } else if (leafletMap) {
        drawLeafletRoutesOnMap(route);
    }
}

function clearRoutePolylines() {
    if (googlePolylines && googlePolylines.length > 0) {
        googlePolylines.forEach(p => {
            if (p && typeof p.setMap === 'function') p.setMap(null);
        });
        googlePolylines = [];
    }
    if (googleMarkers && googleMarkers.length > 0) {
        googleMarkers.forEach(m => {
            if (m && typeof m.setMap === 'function') m.setMap(null);
        });
        googleMarkers = [];
    }
}

// 4. Draw Polylines on Official Google Maps
function drawGoogleRoutesOnMap(selectedRoute) {
    // Clear previous polylines & markers using clearRoutePolylines()
    clearRoutePolylines();

    const bounds = new google.maps.LatLngBounds();
    bounds.extend(currentOriginCoords);

    // 1. Draw alternative routes FIRST in neutral gray (#80868b) with casing
    currentRoutes.forEach((r, altIdx) => {
        if (String(r.routeId) !== String(selectedRoute.routeId)) {
            const coords = parseRouteWaypoints(r);
            if (coords && coords.length > 0) {
                // Background casing for alternative route
                const altCasePoly = new google.maps.Polyline({
                    path: coords,
                    geodesic: true,
                    strokeColor: '#5f6368',
                    strokeOpacity: 0.4,
                    strokeWeight: 8,
                    zIndex: 9,
                    map: googleMap
                });
                googlePolylines.push(altCasePoly);

                const altPoly = new google.maps.Polyline({
                    path: coords,
                    geodesic: true,
                    strokeColor: '#9aa0a6',
                    strokeOpacity: 0.85,
                    strokeWeight: 5,
                    zIndex: 10,
                    map: googleMap
                });
                altPoly.addListener('click', () => selectRoute(r.routeId));
                googlePolylines.push(altPoly);

                // Add alternative route duration pill marker with staggered position
                const fraction = 0.35 + ((altIdx % 3) * 0.15);
                const mid = coords[Math.floor(coords.length * fraction)];
                const pillTime = Math.round(r.estimatedTimeMins);
                const altMarker = new google.maps.Marker({
                    position: mid,
                    map: googleMap,
                    label: {
                        text: `${pillTime} min`,
                        color: '#5f6368',
                        fontSize: '11px',
                        fontWeight: 'bold'
                    },
                    icon: {
                        path: 'M -28,-12 L 28,-12 A 4,4 0 0,1 32,-8 L 32,8 A 4,4 0 0,1 28,12 L -28,12 A 4,4 0 0,1 -32,8 L -32,-8 A 4,4 0 0,1 -28,-12 Z',
                        fillColor: '#ffffff',
                        fillOpacity: 0.95,
                        strokeColor: '#dadce0',
                        strokeWeight: 1.5,
                        scale: 1,
                        labelOrigin: new google.maps.Point(0, 0)
                    },
                    zIndex: 20
                });
                altMarker.addListener('click', () => selectRoute(r.routeId));
                googleMarkers.push(altMarker);

                // Ensure bounds encompass alternative paths
                coords.forEach(c => bounds.extend(c));
            }
        }
    });

    // 2. Draw selected / primary route with high-contrast traffic-aware coloring & dual-layer casing
    const activeCoords = parseRouteWaypoints(selectedRoute);
    if (activeCoords && activeCoords.length > 0) {
        // Outer dark navy/blue glow casing
        const activeCasing = new google.maps.Polyline({
            path: activeCoords,
            geodesic: true,
            strokeColor: '#0d47a1',
            strokeOpacity: 0.5,
            strokeWeight: 10,
            zIndex: 99,
            map: googleMap
        });
        googlePolylines.push(activeCasing);

        // Determine core polyline color based on real-time traffic condition
        let mainPolyColor = '#1a73e8'; // Google Blue (Normal / Fast)
        if (selectedRoute.trafficLevel === 'HEAVY') {
            mainPolyColor = '#d93025'; // Red (Congested)
        } else if (selectedRoute.trafficLevel === 'MODERATE' || selectedRoute.delayMins > 2.0) {
            mainPolyColor = '#ea8600'; // Amber/Orange (Moderate)
        }

        const activePoly = new google.maps.Polyline({
            path: activeCoords,
            geodesic: true,
            strokeColor: mainPolyColor,
            strokeOpacity: 0.95,
            strokeWeight: 6,
            zIndex: 100,
            map: googleMap
        });
        googlePolylines.push(activePoly);

        // Add active route duration pill marker
        const activeMid = activeCoords[Math.floor(activeCoords.length * 0.55)];
        const activeTime = Math.round(selectedRoute.estimatedTimeMins);
        let activeLabelColor = '#188038';
        if (selectedRoute.trafficLevel === 'HEAVY') activeLabelColor = '#d93025';
        else if (selectedRoute.delayMins > 1.0) activeLabelColor = '#e37400';

        const activeMarker = new google.maps.Marker({
            position: activeMid,
            map: googleMap,
            label: {
                text: `${activeTime} min`,
                color: activeLabelColor,
                fontSize: '12px',
                fontWeight: 'bold'
            },
            icon: {
                path: 'M -32,-14 L 32,-14 A 5,5 0 0,1 37,-9 L 37,9 A 5,5 0 0,1 32,14 L -32,14 A 5,5 0 0,1 -37,9 L -37,-9 A 5,5 0 0,1 -32,-14 Z',
                fillColor: '#ffffff',
                fillOpacity: 1,
                strokeColor: '#bdc1c6',
                strokeWeight: 2,
                scale: 1,
                labelOrigin: new google.maps.Point(0, 0)
            },
            zIndex: 120
        });
        googleMarkers.push(activeMarker);

        activeCoords.forEach(c => bounds.extend(c));
        googleMap.fitBounds(bounds, { top: 60, bottom: 60, left: 60, right: 60 });

        // Add destination marker (Google Red Pin)
        const destCoord = activeCoords[activeCoords.length - 1];
        const destMarker = new google.maps.Marker({
            position: destCoord,
            map: googleMap,
            title: selectedRoute.destination,
            icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
            zIndex: 150
        });
        googleMarkers.push(destMarker);
    }
}

// 5. Draw Polylines on Leaflet Styled Canvas
function drawLeafletRoutesOnMap(selectedRoute) {
    if (!leafletMap) return;

    if (leafletActivePolyline) {
        leafletMap.removeLayer(leafletActivePolyline);
        leafletActivePolyline = null;
    }
    leafletAltPolylines.forEach(p => leafletMap.removeLayer(p));
    leafletAltPolylines = [];
    leafletPillMarkers.forEach(m => leafletMap.removeLayer(m));
    leafletPillMarkers = [];
    if (leafletDestMarker) {
        leafletMap.removeLayer(leafletDestMarker);
        leafletDestMarker = null;
    }

    // Ensure container layout is properly sized (especially when switching tabs)
    try {
        leafletMap.invalidateSize();
    } catch (e) {
        console.warn("[Leaflet] invalidateSize failed:", e);
    }

    // 1. Draw Inactive Alternative Routes in Gray (#80868b) with subtle casing
    currentRoutes.forEach((r, altIdx) => {
        if (String(r.routeId) !== String(selectedRoute.routeId)) {
            const waypoints = parseRouteWaypoints(r);
            if (waypoints && waypoints.length > 0) {
                // Outer casing for alternative route
                const altCasePoly = L.polyline(waypoints, {
                    color: '#5f6368',
                    weight: 8,
                    opacity: 0.35,
                    lineCap: 'round',
                    lineJoin: 'round'
                }).addTo(leafletMap);
                leafletAltPolylines.push(altCasePoly);

                const altPoly = L.polyline(waypoints, {
                    color: '#9aa0a6',
                    weight: 5,
                    opacity: 0.85,
                    lineCap: 'round',
                    lineJoin: 'round'
                }).addTo(leafletMap);

                altPoly.on('click', () => selectRoute(r.routeId));
                altCasePoly.on('click', () => selectRoute(r.routeId));
                leafletAltPolylines.push(altPoly);

                // Add time pill matching Google Maps screenshot
                // Distribute pill placement across different fractions of the route geometry so pills never overlap
                const fraction = 0.35 + ((altIdx % 3) * 0.15);
                const mid = waypoints[Math.floor(waypoints.length * fraction)];
                const pillTime = Math.round(r.estimatedTimeMins);
                let timeClass = 'text-muted';
                if (r.trafficLevel === 'MODERATE') timeClass = 'text-warning';
                if (r.trafficLevel === 'HEAVY') timeClass = 'text-danger';

                const pillIcon = L.divIcon({
                    className: 'gmaps-pill-marker-wrapper',
                    html: `
                        <div class="gmaps-pill-bubble alt" onclick="selectRoute('${r.routeId}')" title="Switch to this route">
                            <div class="pill-top"><i class="fa-solid ${getTravelModeIcon(currentTravelMode)} me-1"></i><span class="pill-mins ${timeClass}">${pillTime} min</span></div>
                            <div class="pill-dist">${r.distanceKm} km</div>
                        </div>
                    `,
                    iconSize: [68, 38],
                    iconAnchor: [34, 19]
                });
                const pillMarker = L.marker(mid, { icon: pillIcon, zIndexOffset: 200 }).addTo(leafletMap);
                leafletPillMarkers.push(pillMarker);
            }
        }
    });

    // 2. Draw Active Selected Route with high-contrast traffic-aware coloring & dual-layer casing
    const activeWaypoints = parseRouteWaypoints(selectedRoute);
    if (activeWaypoints && activeWaypoints.length > 0) {
        // Outer dark navy/blue casing for visual depth and separation from background tiles
        const casingPoly = L.polyline(activeWaypoints, {
            color: '#0d47a1',
            weight: 10,
            opacity: 0.5,
            lineCap: 'round',
            lineJoin: 'round'
        }).addTo(leafletMap);
        leafletAltPolylines.push(casingPoly);

        // Determine core polyline color based on real-time traffic condition
        let mainPolyColor = '#1a73e8'; // Google Blue (Normal / Fast)
        if (selectedRoute.trafficLevel === 'HEAVY') {
            mainPolyColor = '#d93025'; // Red (Congested)
        } else if (selectedRoute.trafficLevel === 'MODERATE' || selectedRoute.delayMins > 2.0) {
            mainPolyColor = '#ea8600'; // Amber/Orange (Moderate)
        }

        leafletActivePolyline = L.polyline(activeWaypoints, {
            color: mainPolyColor,
            weight: 6,
            opacity: 0.96,
            lineCap: 'round',
            lineJoin: 'round'
        }).addTo(leafletMap);

        // Fit bounds to enclose all routes (alternatives + primary)
        try {
            let groupBounds = leafletActivePolyline.getBounds();
            leafletAltPolylines.forEach(p => {
                if (p && typeof p.getBounds === 'function') {
                    const b = p.getBounds();
                    if (b && b.isValid && b.isValid()) {
                        groupBounds.extend(b);
                    }
                }
            });
            if (groupBounds && groupBounds.isValid && groupBounds.isValid()) {
                leafletMap.fitBounds(groupBounds, { padding: [50, 50], maxZoom: 15 });
            }
        } catch (fitErr) {
            console.warn("[Leaflet] fitBounds error:", fitErr);
        }

        // Add Active Route Floating Google Maps Pill
        const midIndex = Math.floor(activeWaypoints.length * 0.55);
        const midCoord = activeWaypoints[midIndex];
        const activeTime = Math.round(selectedRoute.estimatedTimeMins);
        let activeTimeColor = '#188038'; // Green if smooth
        if (selectedRoute.trafficLevel === 'HEAVY') activeTimeColor = '#d93025';
        else if (selectedRoute.delayMins > 1.0) activeTimeColor = '#e37400';

        const activePillIcon = L.divIcon({
            className: 'gmaps-pill-marker-wrapper',
            html: `
                <div class="gmaps-pill-bubble active" title="Selected Best Route">
                    <div class="pill-top"><i class="fa-solid ${getTravelModeIcon(currentTravelMode)} me-1"></i><span class="pill-mins" style="color:${activeTimeColor};">${activeTime} min</span></div>
                    <div class="pill-dist">${selectedRoute.distanceKm} km</div>
                </div>
            `,
            iconSize: [72, 40],
            iconAnchor: [36, 20]
        });
        const activePill = L.marker(midCoord, { icon: activePillIcon, zIndexOffset: 500 }).addTo(leafletMap);
        leafletPillMarkers.push(activePill);

        // Add Destination Pin Marker (Enhanced Google Red Pin with shadow)
        const destCoord = activeWaypoints[activeWaypoints.length - 1];
        const destIcon = L.divIcon({
            className: 'gmaps-dest-icon',
            html: `<div style="color:#d93025; font-size:30px; filter:drop-shadow(0 3px 6px rgba(0,0,0,0.5)); text-align:center;"><i class="fa-solid fa-location-dot"></i></div>`,
            iconSize: [30, 30],
            iconAnchor: [15, 30]
        });
        leafletDestMarker = L.marker(destCoord, { icon: destIcon }).addTo(leafletMap)
            .bindPopup(`<b>${selectedRoute.destination}</b><br><small style="color:${mainPolyColor};">via ${selectedRoute.primaryRoad}</small><br>ETA: <b>${selectedRoute.eta || '--'}</b> (${selectedRoute.distanceKm} km)`)
            .openPopup();
    }
}

// Decode Google Encoded Polyline algorithm into [lat, lng] array
function decodePolylineToPoints(encoded) {
    if (!encoded || typeof encoded !== 'string') return [];
    const points = [];
    let index = 0, len = encoded.length;
    let lat = 0, lng = 0;

    while (index < len) {
        let b, shift = 0, result = 0;
        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20 && index < len);
        const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
        lat += dlat;

        shift = 0;
        result = 0;
        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20 && index < len);
        const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
        lng += dlng;

        points.push([lat / 1e5, lng / 1e5]);
    }
    return points;
}

// Parse waypoints array or decode polyline
function parseRouteWaypoints(route) {
    if (!route) return [];

    // If running on official Google Maps
    if (isGoogleMapsLoaded && window.google && window.google.maps) {
        if (route.encodedPolyline && window.google.maps.geometry && window.google.maps.geometry.encoding) {
            try {
                const decoded = google.maps.geometry.encoding.decodePath(route.encodedPolyline);
                if (decoded && decoded.length > 0) return decoded;
            } catch (e) {
                console.warn("[Geometry] Google decodePath failed:", e);
            }
        }
        if (route.encodedPolyline) {
            try {
                const pts = decodePolylineToPoints(route.encodedPolyline);
                if (pts && pts.length > 0) {
                    return pts.map(p => ({ lat: p[0], lng: p[1] }));
                }
            } catch (e) {
                console.warn("[Geometry] Standalone polyline decode failed:", e);
            }
        }
        if (route.waypointsJson) {
            try {
                const raw = JSON.parse(route.waypointsJson);
                if (Array.isArray(raw) && raw.length > 0) {
                    return raw.map(pt => {
                        if (Array.isArray(pt)) return { lat: Number(pt[0]), lng: Number(pt[1]) };
                        if (pt && typeof pt === 'object') return { lat: Number(pt.lat), lng: Number(pt.lng) };
                        return pt;
                    });
                }
            } catch (e) {
                console.warn("[Geometry] JSON parse failed:", e);
            }
        }
        return [];
    }

    // Leaflet canvas mode: expects [[lat, lng], ...]
    if (route.encodedPolyline) {
        try {
            const pts = decodePolylineToPoints(route.encodedPolyline);
            if (pts && pts.length > 0) return pts;
        } catch (e) {
            console.warn("[Geometry] Leaflet encodedPolyline decode failed:", e);
        }
    }
    if (route.waypointsJson) {
        try {
            const raw = JSON.parse(route.waypointsJson);
            if (Array.isArray(raw) && raw.length > 0) {
                return raw.map(pt => {
                    if (Array.isArray(pt)) return [Number(pt[0]), Number(pt[1])];
                    if (pt && typeof pt === 'object') return [Number(pt.lat), Number(pt.lng)];
                    return pt;
                });
            }
        } catch (e) {
            console.warn("[Geometry] Leaflet waypointsJson parse failed:", e);
        }
    }
    return [];
}

// 6. Dual Origin & Destination Autocomplete (India-Wide Search)
function initOriginAutocomplete() {
    const originInput = document.getElementById('gmaps-origin-input');
    const dropdown = document.getElementById('origin-autocomplete-dropdown');
    if (!originInput || !dropdown) return;

    let debounceTimer = null;

    originInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(debounceTimer);

        if (query.length < 2) {
            dropdown.classList.add('d-none');
            return;
        }

        debounceTimer = setTimeout(async () => {
            try {
                const res = await fetch('/api/search/place', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query: query })
                });

                if (res.ok) {
                    const places = await res.json();
                    renderOriginDropdown(places, dropdown);
                }
            } catch (err) {
                console.warn("[Places Origin] Autocomplete search error:", err);
            }
        }, 300);
    });

    originInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            dropdown.classList.add('d-none');
            currentOrigin = originInput.value.trim();
            calculateAndDisplayRoutes();
        }
    });

    document.addEventListener('click', (e) => {
        if (!originInput.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.add('d-none');
        }
    });
}

function renderOriginDropdown(places, dropdown) {
    if (!places || places.length === 0) {
        dropdown.classList.add('d-none');
        return;
    }

    dropdown.innerHTML = '';
    places.forEach(p => {
        const div = document.createElement('div');
        div.className = 'autocomplete-item';
        div.innerHTML = `
            <i class="fa-solid fa-location-dot text-primary"></i>
            <div>
                <div class="item-main">${p.mainText || p.description}</div>
                <div class="item-sub">${p.secondaryText || 'India'}</div>
            </div>
        `;
        div.onclick = () => {
            const originInput = document.getElementById('gmaps-origin-input');
            const placeText = p.description || p.mainText;
            if (originInput) originInput.value = placeText;
            currentOrigin = placeText;
            currentOriginPlaceId = p.placeId || null;
            if (p.lat && p.lng) {
                currentOriginCoords = { lat: p.lat, lng: p.lng };
            }
            dropdown.classList.add('d-none');
            calculateAndDisplayRoutes();
        };
        dropdown.appendChild(div);
    });

    dropdown.classList.remove('d-none');
}

function initDestinationAutocomplete() {
    const destInput = document.getElementById('gmaps-dest-input');
    const dropdown = document.getElementById('places-autocomplete-dropdown');
    if (!destInput || !dropdown) return;

    let debounceTimer = null;

    destInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(debounceTimer);

        if (query.length < 2) {
            dropdown.classList.add('d-none');
            return;
        }

        debounceTimer = setTimeout(async () => {
            try {
                const res = await fetch('/api/search/place', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query: query })
                });

                if (res.ok) {
                    const places = await res.json();
                    renderPlacesDropdown(places, dropdown);
                }
            } catch (err) {
                console.warn("[Places] Autocomplete search error:", err);
            }
        }, 300);
    });

    destInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            dropdown.classList.add('d-none');
            calculateAndDisplayRoutes();
        }
    });

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
        if (!destInput.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.add('d-none');
        }
    });
}

function renderPlacesDropdown(places, dropdown) {
    if (!places || places.length === 0) {
        dropdown.classList.add('d-none');
        return;
    }

    dropdown.innerHTML = '';
    places.forEach(p => {
        const div = document.createElement('div');
        div.className = 'autocomplete-item';
        div.innerHTML = `
            <i class="fa-solid fa-location-dot text-danger"></i>
            <div>
                <div class="item-main">${p.mainText || p.description}</div>
                <div class="item-sub">${p.secondaryText || 'India'}</div>
            </div>
        `;
        div.onclick = () => {
            const destInput = document.getElementById('gmaps-dest-input');
            const placeText = p.description || p.mainText;
            if (destInput) destInput.value = placeText;
            currentDestination = placeText;
            currentDestinationPlaceId = p.placeId || null;
            if (p.lat && p.lng) {
                currentDestinationCoords = { lat: p.lat, lng: p.lng };
            }
            dropdown.classList.add('d-none');
            calculateAndDisplayRoutes();
        };
        dropdown.appendChild(div);
    });

    dropdown.classList.remove('d-none');
}

function initGooglePlacesAutocomplete() {
    const destInput = document.getElementById('gmaps-dest-input');
    const origInput = document.getElementById('gmaps-origin-input');
    if (!isGoogleMapsLoaded || !window.google || !window.google.maps || !window.google.maps.places) return;

    try {
        if (destInput) {
            googleAutocomplete = new google.maps.places.Autocomplete(destInput, {
                componentRestrictions: { country: 'in' },
                fields: ['place_id', 'geometry', 'name', 'formatted_address']
            });

            googleAutocomplete.addListener('place_changed', () => {
                const place = googleAutocomplete.getPlace();
                if (place) {
                    currentDestinationPlaceId = place.place_id || null;
                    if (place.geometry && place.geometry.location) {
                        currentDestinationCoords = {
                            lat: place.geometry.location.lat(),
                            lng: place.geometry.location.lng()
                        };
                    }
                    currentDestination = place.formatted_address || place.name;
                    calculateAndDisplayRoutes();
                }
            });
        }

        if (origInput) {
            const originAutocomplete = new google.maps.places.Autocomplete(origInput, {
                componentRestrictions: { country: 'in' },
                fields: ['place_id', 'geometry', 'name', 'formatted_address']
            });

            originAutocomplete.addListener('place_changed', () => {
                const place = originAutocomplete.getPlace();
                if (place) {
                    currentOriginPlaceId = place.place_id || null;
                    if (place.geometry && place.geometry.location) {
                        currentOriginCoords = {
                            lat: place.geometry.location.lat(),
                            lng: place.geometry.location.lng()
                        };
                    }
                    currentOrigin = place.formatted_address || place.name;
                    calculateAndDisplayRoutes();
                }
            });
        }

        // Live Traffic Page Search Autocomplete
        const trafficSearchInput = document.getElementById('live-traffic-search-input');
        if (trafficSearchInput) {
            const trafficAutocomplete = new google.maps.places.Autocomplete(trafficSearchInput, {
                componentRestrictions: { country: 'in' },
                fields: ['place_id', 'geometry', 'name', 'formatted_address']
            });

            trafficAutocomplete.addListener('place_changed', () => {
                const place = trafficAutocomplete.getPlace();
                if (place && place.geometry && place.geometry.location) {
                    panTrafficMapToLatLng(place.geometry.location.lat(), place.geometry.location.lng(), place.formatted_address || place.name);
                }
            });
        }
    } catch (e) {
        console.warn("[Places] Native Autocomplete attach error:", e);
    }
}

// 7. Use Browser Current Location for Origin
function useCurrentLocationAsOrigin() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser. Continuing with SR University as origin.");
        resetOriginToSRU();
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (pos) => {
            currentOriginCoords = {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude
            };
            currentOrigin = "Your Current Location";
            const originInput = document.getElementById('gmaps-origin-input');
            if (originInput) originInput.value = "Your Location (" + currentOriginCoords.lat.toFixed(4) + ", " + currentOriginCoords.lng.toFixed(4) + ")";
            
            // Recenter map
            if (isGoogleMapsLoaded && googleMap) {
                googleMap.setCenter(currentOriginCoords);
            } else if (leafletMap) {
                leafletMap.setView([currentOriginCoords.lat, currentOriginCoords.lng], 13);
            }
            calculateAndDisplayRoutes();
        },
        (err) => {
            console.warn("Geolocation denied or error:", err.message);
            alert("Location permission was denied or unavailable. Using default origin: SR University Campus, Hanamkonda.");
            resetOriginToSRU();
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

function resetOriginToSRU() {
    currentOriginCoords = { lat: SRU_DEFAULT_COORDS.lat, lng: SRU_DEFAULT_COORDS.lng };
    currentOrigin = SRU_DEFAULT_ADDRESS;
    const originInput = document.getElementById('gmaps-origin-input');
    if (originInput) originInput.value = "SR University, Ananthasagar, Hasanparthy, Hanamkonda";
    recenterToSRU();
    calculateAndDisplayRoutes();
}

function recenterToSRU() {
    if (isGoogleMapsLoaded && googleMap) {
        googleMap.setCenter(SRU_DEFAULT_COORDS);
        googleMap.setZoom(12);
    } else if (leafletMap) {
        leafletMap.setView([SRU_DEFAULT_COORDS.lat, SRU_DEFAULT_COORDS.lng], 12);
    }
}

function swapOriginDestination() {
    const originInput = document.getElementById('gmaps-origin-input');
    const destInput = document.getElementById('gmaps-dest-input');
    if (!originInput || !destInput) return;

    const temp = originInput.value;
    originInput.value = destInput.value;
    destInput.value = temp;

    const tempCoords = currentOriginCoords;
    currentOriginCoords = currentDestinationCoords || SRU_DEFAULT_COORDS;
    currentDestinationCoords = tempCoords;

    currentOrigin = originInput.value;
    currentDestination = destInput.value;

    calculateAndDisplayRoutes();
}

// 8. INTERNAL TURN-BY-TURN NAVIGATION SYSTEM (STAYS COMPLETELY INSIDE PORTAL)
function startNavigation() {
    if (!currentRoutes || currentRoutes.length === 0) {
        alert("Please search and select a route first.");
        return;
    }
    const route = currentRoutes.find(r => r.routeId === selectedRouteId) || currentRoutes[0];
    startInternalNavigation(route);
}

function startInternalNavigation(route) {
    if (!route) return;
    isNavigating = true;
    activeNavigationRoute = route;
    offRouteTriggered = false;

    // Show navigation HUD overlay and hide floating search
    const overlay = document.getElementById('internal-navigation-overlay');
    const searchBar = document.getElementById('gmaps-floating-searchbar');
    if (overlay) overlay.classList.remove('d-none');
    if (searchBar) searchBar.classList.add('d-none');

    // Build turn-by-turn guidance steps from route waypoints / corridor data
    generateNavigationSteps(route);
    currentStepIndex = 0;
    updateNavigationHUD();

    // Setup GPS Live Position Tracking
    startGpsTracking();

    // Zoom into route origin / vehicle location
    const waypoints = parseRouteWaypoints(route);
    if (waypoints && waypoints.length > 0) {
        const startPoint = waypoints[0];
        updateVehicleMarkerOnMap(startPoint.lat || startPoint[0], startPoint.lng || startPoint[1]);
        if (isGoogleMapsLoaded && googleMap) {
            googleMap.setCenter(startPoint);
            googleMap.setZoom(16);
        } else if (leafletMap) {
            const lat = startPoint.lat !== undefined ? startPoint.lat : startPoint[0];
            const lng = startPoint.lng !== undefined ? startPoint.lng : startPoint[1];
            leafletMap.setView([lat, lng], 16);
        }
    }
}

function generateNavigationSteps(route) {
    if (route.navigationSteps && Array.isArray(route.navigationSteps) && route.navigationSteps.length > 0) {
        navigationSteps = route.navigationSteps;
        return;
    }

    const road = route.primaryRoad || route.routeName || "NH 563";
    const dest = route.destination || "Destination";
    const dist = route.distanceKm || 16.2;
    const time = route.estimatedTimeMins || 28;

    navigationSteps = [
        {
            instruction: `Head out from ${route.source.split(',')[0]} onto ${road}`,
            distanceMeters: 400,
            distanceText: "In 400 m",
            roadName: road,
            icon: "fa-arrow-up",
            nextPreview: `Continue along ${road}`
        },
        {
            instruction: `Continue straight on ${road} toward Kazipet / Hanamkonda corridor`,
            distanceMeters: Math.round(dist * 500),
            distanceText: `For ${(dist * 0.5).toFixed(1)} km`,
            roadName: road,
            icon: "fa-arrow-turn-up",
            nextPreview: `Prepare to merge toward ${dest}`
        },
        {
            instruction: `Take the slight right ramp toward ${dest}`,
            distanceMeters: 800,
            distanceText: "In 800 m",
            roadName: `${road} Link`,
            icon: "fa-arrow-turn-right",
            nextPreview: `Destination will be on the left`
        },
        {
            instruction: `Arrive at ${dest}`,
            distanceMeters: 100,
            distanceText: "In 100 m",
            roadName: dest,
            icon: "fa-flag-checkered",
            nextPreview: "You have arrived"
        }
    ];
}

function updateNavigationHUD() {
    if (!isNavigating || !activeNavigationRoute) return;

    const step = navigationSteps[currentStepIndex];
    if (!step) {
        showArrivalModal();
        return;
    }

    const roadEl = document.getElementById('nav-active-road-name');
    const distEl = document.getElementById('nav-step-distance');
    const instEl = document.getElementById('nav-step-instruction');
    const prevEl = document.getElementById('nav-next-step-preview');
    const iconEl = document.getElementById('nav-step-icon');

    if (roadEl) roadEl.innerText = step.roadName;
    if (distEl) distEl.innerText = step.distanceText;
    if (instEl) instEl.innerText = step.instruction;
    if (prevEl) prevEl.innerText = step.nextPreview;
    if (iconEl) {
        iconEl.className = `fa-solid ${step.icon} text-white fs-2`;
    }

    // Update bottom metrics
    const remainingFraction = Math.max(0.05, 1 - (currentStepIndex / Math.max(1, navigationSteps.length - 1)));
    const remainingMins = Math.round(activeNavigationRoute.estimatedTimeMins * remainingFraction);
    const remainingKm = (activeNavigationRoute.distanceKm * remainingFraction).toFixed(1);

    const timeEl = document.getElementById('nav-remaining-time');
    const remDistEl = document.getElementById('nav-remaining-dist');
    const etaEl = document.getElementById('nav-eta-time');
    const progEl = document.getElementById('nav-progress-bar');

    if (timeEl) timeEl.innerText = `${remainingMins} min`;
    if (remDistEl) remDistEl.innerText = `${remainingKm} km`;
    if (etaEl) {
        const etaDate = new Date(Date.now() + remainingMins * 60000);
        etaEl.innerText = `ETA ${etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (progEl) {
        const percent = Math.min(100, Math.round(((currentStepIndex) / (navigationSteps.length - 1)) * 100));
        progEl.style.width = `${percent}%`;
    }
}

// Step forward in simulation / progress
function simulateNextNavigationStep() {
    if (!isNavigating) return;
    currentStepIndex++;
    if (currentStepIndex >= navigationSteps.length) {
        showArrivalModal();
    } else {
        updateNavigationHUD();
        // Move vehicle marker along route
        const waypoints = parseRouteWaypoints(activeNavigationRoute);
        if (waypoints && waypoints.length > 0) {
            const idx = Math.min(waypoints.length - 1, Math.floor((currentStepIndex / navigationSteps.length) * waypoints.length));
            const pt = waypoints[idx];
            const lat = pt.lat !== undefined ? pt.lat : pt[0];
            const lng = pt.lng !== undefined ? pt.lng : pt[1];
            updateVehicleMarkerOnMap(lat, lng);
        }
    }
}

// Live GPS Position Tracking (navigator.geolocation.watchPosition)
function startGpsTracking() {
    if (navigator.geolocation) {
        geolocationWatchId = navigator.geolocation.watchPosition(
            (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                currentGpsPosition = { lat, lng };
                updateVehicleMarkerOnMap(lat, lng);
                checkOffRouteThreshold(lat, lng);
            },
            (err) => {
                console.warn("[Nav GPS] watchPosition warning:", err.message);
            },
            { enableHighAccuracy: true, maximumAge: 2000, timeout: 5000 }
        );
    }
}

function updateVehicleMarkerOnMap(lat, lng, heading = 0) {
    if (isGoogleMapsLoaded && googleMap) {
        if (!navVehicleMarker) {
            navVehicleMarker = new google.maps.Marker({
                position: { lat, lng },
                map: googleMap,
                title: "Current Vehicle Position",
                icon: {
                    path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                    scale: 7,
                    fillColor: "#1a73e8",
                    fillOpacity: 1,
                    strokeWeight: 3,
                    strokeColor: "#ffffff",
                    rotation: heading || 0
                }
            });
        } else {
            navVehicleMarker.setPosition({ lat, lng });
            if (heading !== undefined && heading !== null) {
                const icon = navVehicleMarker.getIcon();
                if (icon && typeof icon === 'object') {
                    icon.rotation = heading;
                    navVehicleMarker.setIcon(icon);
                }
            }
        }
        googleMap.panTo({ lat, lng });
    } else if (leafletMap) {
        const vehicleHtml = `
            <div class="live-gps-vehicle-marker" style="transform: rotate(${heading || 0}deg);">
                <i class="fa-solid fa-location-arrow"></i>
                <div class="vehicle-halo"></div>
            </div>
        `;
        if (!navLeafletVehicleMarker) {
            const vehicleIcon = L.divIcon({
                className: 'live-gps-vehicle-wrapper',
                html: vehicleHtml,
                iconSize: [46, 46],
                iconAnchor: [23, 23]
            });
            navLeafletVehicleMarker = L.marker([lat, lng], { icon: vehicleIcon, zIndexOffset: 1000 }).addTo(leafletMap);
        } else {
            navLeafletVehicleMarker.setLatLng([lat, lng]);
            const iconEl = navLeafletVehicleMarker.getElement();
            if (iconEl) {
                const markerBox = iconEl.querySelector('.live-gps-vehicle-marker');
                if (markerBox) {
                    markerBox.style.transform = `rotate(${heading || 0}deg)`;
                }
            }
        }
        leafletMap.panTo([lat, lng]);
    }
}

// Off-Route Threshold & Auto-Recalculate
function checkOffRouteThreshold(lat, lng) {
    if (!isNavigating || !activeNavigationRoute || offRouteTriggered) return;

    const waypoints = parseRouteWaypoints(activeNavigationRoute);
    if (!waypoints || waypoints.length === 0) return;

    let minDistanceMeters = Infinity;
    waypoints.forEach(pt => {
        const ptLat = pt.lat !== undefined ? pt.lat : pt[0];
        const ptLng = pt.lng !== undefined ? pt.lng : pt[1];
        const d = computeHaversineMeters(lat, lng, ptLat, ptLng);
        if (d < minDistanceMeters) minDistanceMeters = d;
    });

    // If user is more than 200 meters off the calculated polyline
    if (minDistanceMeters > 200) {
        offRouteTriggered = true;
        handleOffRouteRecalculation(lat, lng);
    }
}

function computeHaversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

async function handleOffRouteRecalculation(lat, lng) {
    const banner = document.getElementById('nav-off-route-banner');
    if (banner) banner.classList.remove('d-none');

    try {
        const res = await fetch('/api/routes/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                origin: `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
                originLat: lat,
                originLng: lng,
                destination: activeNavigationRoute.destination,
                travelMode: currentTravelMode
            })
        });

        if (res.ok) {
            const routes = await res.json();
            if (routes && routes.length > 0) {
                activeNavigationRoute = routes[0];
                generateNavigationSteps(activeNavigationRoute);
                currentStepIndex = 0;
                selectRoute(activeNavigationRoute.routeId);
                updateNavigationHUD();
                setTimeout(() => {
                    if (banner) banner.classList.add('d-none');
                    offRouteTriggered = false;
                }, 2500);
            }
        }
    } catch (e) {
        console.warn("[Nav Off-Route] Recalculation error:", e);
    }
}

function showArrivalModal() {
    const arrivalBanner = document.getElementById('nav-arrival-banner');
    const destName = document.getElementById('nav-arrival-dest-name');
    const distEl = document.getElementById('nav-arrival-dist');
    const timeEl = document.getElementById('nav-arrival-time');

    if (destName) destName.innerText = `You have reached ${activeNavigationRoute ? activeNavigationRoute.destination : 'your destination'}.`;
    if (distEl) distEl.innerText = `${activeNavigationRoute ? activeNavigationRoute.distanceKm : 16.2} km`;
    if (timeEl) timeEl.innerText = `${activeNavigationRoute ? activeNavigationRoute.estimatedTimeMins : 28} min`;

    if (arrivalBanner) arrivalBanner.classList.remove('d-none');
}

function exitInternalNavigation() {
    isNavigating = false;
    if (geolocationWatchId !== null) {
        navigator.geolocation.clearWatch(geolocationWatchId);
        geolocationWatchId = null;
    }

    const overlay = document.getElementById('internal-navigation-overlay');
    const searchBar = document.getElementById('gmaps-floating-searchbar');
    const arrivalBanner = document.getElementById('nav-arrival-banner');
    const offRouteBanner = document.getElementById('nav-off-route-banner');

    // Stop route simulation if active
    stopRouteSimulation();

    if (overlay) overlay.classList.add('d-none');
    if (arrivalBanner) arrivalBanner.classList.add('d-none');
    if (offRouteBanner) offRouteBanner.classList.add('d-none');
    if (searchBar) searchBar.classList.remove('d-none');

    // Remove navigation vehicle marker
    if (navVehicleMarker) {
        navVehicleMarker.setMap(null);
        navVehicleMarker = null;
    }
    if (navLeafletVehicleMarker && leafletMap) {
        leafletMap.removeLayer(navLeafletVehicleMarker);
        navLeafletVehicleMarker = null;
    }

    // Re-draw standard routes
    if (activeNavigationRoute) {
        selectRoute(activeNavigationRoute.routeId);
    }
}

// ============================================================================
// LIVE ROUTE NAVIGATION SIMULATION & LIVE ETA COUNTDOWN ENGINE
// ============================================================================
function startRouteSimulation() {
    if (!currentRoutes || currentRoutes.length === 0) {
        alert("Please calculate and select a route first to simulate navigation.");
        return;
    }
    const route = currentRoutes.find(r => r.routeId === selectedRouteId) || currentRoutes[0];
    startInternalNavigation(route);

    // Prepare dense interpolated waypoints along route for butter-smooth animation
    prepareDenseRouteCoordinates(route);

    // Start automated movement loop
    isRouteSimActive = true;
    updateSimulationPlayPauseBtn(true);
    runRouteSimulationLoop();
}

function prepareDenseRouteCoordinates(route) {
    const rawWaypoints = parseRouteWaypoints(route);
    routeSimDenseCoordinates = [];
    routeSimCurrentCoordIndex = 0;

    if (!rawWaypoints || rawWaypoints.length < 2) return;

    // Subdivide segments into dense ~25m micro-waypoints for realistic continuous motion
    for (let i = 0; i < rawWaypoints.length - 1; i++) {
        const p1 = rawWaypoints[i];
        const p2 = rawWaypoints[i + 1];
        const lat1 = p1.lat !== undefined ? p1.lat : p1[0];
        const lng1 = p1.lng !== undefined ? p1.lng : p1[1];
        const lat2 = p2.lat !== undefined ? p2.lat : p2[0];
        const lng2 = p2.lng !== undefined ? p2.lng : p2[1];

        const dist = computeHaversineMeters(lat1, lng1, lat2, lng2);
        const steps = Math.max(1, Math.min(30, Math.floor(dist / 30)));

        for (let s = 0; s < steps; s++) {
            const fraction = s / steps;
            const interpLat = lat1 + (lat2 - lat1) * fraction;
            const interpLng = lng1 + (lng2 - lng1) * fraction;
            const heading = calculateBearing(lat1, lng1, lat2, lng2);
            routeSimDenseCoordinates.push({ lat: interpLat, lng: interpLng, heading: heading });
        }
    }

    const lastPt = rawWaypoints[rawWaypoints.length - 1];
    routeSimDenseCoordinates.push({
        lat: lastPt.lat !== undefined ? lastPt.lat : lastPt[0],
        lng: lastPt.lng !== undefined ? lastPt.lng : lastPt[1],
        heading: 0
    });
}

function calculateBearing(lat1, lon1, lat2, lon2) {
    const y = Math.sin((lon2 - lon1) * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
    const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
              Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos((lon2 - lon1) * Math.PI / 180);
    const brng = Math.atan2(y, x) * 180 / Math.PI;
    return (brng + 360) % 360;
}

function runRouteSimulationLoop() {
    if (routeSimTimer) clearInterval(routeSimTimer);

    // Tick every 400ms adjusted by speed multiplier
    const tickInterval = Math.max(100, Math.round(500 / routeSimSpeedMultiplier));

    routeSimTimer = setInterval(() => {
        if (!isRouteSimActive || !isNavigating) {
            clearInterval(routeSimTimer);
            routeSimTimer = null;
            return;
        }

        if (routeSimCurrentCoordIndex >= routeSimDenseCoordinates.length - 1) {
            // Reached destination!
            clearInterval(routeSimTimer);
            routeSimTimer = null;
            isRouteSimActive = false;
            updateSimulationPlayPauseBtn(false);
            showArrivalModal();
            return;
        }

        // Advance vehicle by 1 or more coordinate ticks depending on speed
        routeSimCurrentCoordIndex += 1;
        const currentPt = routeSimDenseCoordinates[routeSimCurrentCoordIndex];
        if (currentPt) {
            routeSimHeading = currentPt.heading || 0;
            updateVehicleMarkerOnMap(currentPt.lat, currentPt.lng, routeSimHeading);

            // Compute dynamic remaining distance & live ETA countdown
            updateRouteLiveMetrics();
        }
    }, tickInterval);
}

function updateRouteLiveMetrics() {
    if (!activeNavigationRoute || routeSimDenseCoordinates.length === 0) return;

    const totalPoints = routeSimDenseCoordinates.length;
    const progressFraction = routeSimCurrentCoordIndex / totalPoints;
    const remainingFraction = Math.max(0, 1 - progressFraction);

    const totalDistKm = activeNavigationRoute.distanceKm || 16.2;
    const totalMins = activeNavigationRoute.estimatedTimeMins || 28;

    const remainingKm = (totalDistKm * remainingFraction).toFixed(1);
    const remainingSecs = Math.max(0, Math.round(totalMins * 60 * remainingFraction));
    const remMins = Math.floor(remainingSecs / 60);
    const remSecs = remainingSecs % 60;

    // Display formatted countdown: e.g. "12m 45s" or "< 1 min"
    const timeDisplay = remMins > 0 ? `${remMins}m ${remSecs}s` : `${remSecs}s`;

    const timeEl = document.getElementById('nav-remaining-time');
    const remDistEl = document.getElementById('nav-remaining-dist');
    const etaEl = document.getElementById('nav-eta-time');
    const progEl = document.getElementById('nav-progress-bar');

    if (timeEl) timeEl.innerHTML = `<span class="text-success"><i class="fa-solid fa-clock me-1"></i>${timeDisplay}</span>`;
    if (remDistEl) remDistEl.innerText = `${remainingKm} km`;
    if (etaEl) {
        const now = new Date();
        const etaDate = new Date(now.getTime() + remainingSecs * 1000);
        etaEl.innerText = `ETA ${etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
    }
    if (progEl) {
        const percent = Math.min(100, Math.round(progressFraction * 100));
        progEl.style.width = `${percent}%`;
    }

    // Automatically synchronize navigation turn-by-turn guidance steps
    if (navigationSteps && navigationSteps.length > 0) {
        const stepIdx = Math.min(navigationSteps.length - 1, Math.floor(progressFraction * navigationSteps.length));
        if (stepIdx !== currentStepIndex) {
            currentStepIndex = stepIdx;
            const step = navigationSteps[currentStepIndex];
            if (step) {
                const roadEl = document.getElementById('nav-active-road-name');
                const distEl = document.getElementById('nav-step-distance');
                const instEl = document.getElementById('nav-step-instruction');
                const prevEl = document.getElementById('nav-next-step-preview');
                const iconEl = document.getElementById('nav-step-icon');

                if (roadEl) roadEl.innerText = step.roadName;
                if (distEl) distEl.innerText = step.distanceText;
                if (instEl) instEl.innerText = step.instruction;
                if (prevEl) prevEl.innerText = step.nextPreview;
                if (iconEl) iconEl.className = `fa-solid ${step.icon} text-white fs-2`;
            }
        }
    }
}

function toggleSimulationPlayback() {
    if (!isNavigating) {
        startRouteSimulation();
        return;
    }

    isRouteSimActive = !isRouteSimActive;
    updateSimulationPlayPauseBtn(isRouteSimActive);

    if (isRouteSimActive) {
        if (routeSimDenseCoordinates.length === 0 && activeNavigationRoute) {
            prepareDenseRouteCoordinates(activeNavigationRoute);
        }
        runRouteSimulationLoop();
    } else {
        if (routeSimTimer) {
            clearInterval(routeSimTimer);
            routeSimTimer = null;
        }
    }
}

function updateSimulationPlayPauseBtn(isPlaying) {
    const iconEl = document.getElementById('icon-sim-playpause');
    const labelEl = document.getElementById('label-sim-playpause');

    if (iconEl) iconEl.className = isPlaying ? "fa-solid fa-pause me-1" : "fa-solid fa-play me-1";
    if (labelEl) labelEl.innerText = isPlaying ? "Pause" : "Simulate";
}

function setSimSpeed(multiplier) {
    routeSimSpeedMultiplier = multiplier;
    document.querySelectorAll('.sim-speed-btn').forEach(btn => {
        btn.classList.toggle('active', btn.id === `btn-speed-${multiplier}x`);
    });

    if (isRouteSimActive) {
        runRouteSimulationLoop();
    }
}

function stopRouteSimulation() {
    isRouteSimActive = false;
    if (routeSimTimer) {
        clearInterval(routeSimTimer);
        routeSimTimer = null;
    }
    routeSimCurrentCoordIndex = 0;
    routeSimDenseCoordinates = [];
    updateSimulationPlayPauseBtn(false);
}

function planAnotherRoute() {
    exitInternalNavigation();
    const destInput = document.getElementById('gmaps-dest-input');
    if (destInput) {
        destInput.value = '';
        destInput.focus();
    }
}

function copyRouteShareUrl() {
    const shareUrl = `${window.location.origin}/?dest=${encodeURIComponent(currentDestination)}&orig=${encodeURIComponent(currentOrigin)}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
        alert("🔗 SR University Route URL copied to clipboard!\n" + shareUrl);
    });
}

async function saveCurrentRouteToDb() {
    if (!currentRoutes || currentRoutes.length === 0) return;
    const route = currentRoutes.find(r => r.routeId === selectedRouteId) || currentRoutes[0];

    try {
        const res = await fetch('/api/routes/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(route)
        });
        if (res.ok) {
            alert(`✅ Route to "${route.destination}" saved to your profile!`);
            fetchCommuteHistory();
        }
    } catch (e) {
        console.warn("Could not save route:", e);
    }
}

// 9. Quick Presets (India-Wide & Telangana)
const PRESET_COORDINATES = {
    'Hanamkonda Bus Station': { lat: 18.002996, lng: 79.566999 },
    'Hanamkonda': { lat: 18.003011, lng: 79.567022 },
    'Kazipet Junction': { lat: 17.974963, lng: 79.511142 },
    'Kazipet Railway Station': { lat: 17.974963, lng: 79.511142 },
    'Kazipet Railway Stadium': { lat: 17.981880, lng: 79.522240 },
    'NIT Warangal': { lat: 17.983900, lng: 79.531200 },
    'Warangal Railway Station': { lat: 17.973181, lng: 79.605590 },
    'Warangal Fort': { lat: 17.954700, lng: 79.616300 },
    'Bhadrakali Temple, Warangal': { lat: 17.994400, lng: 79.574600 },
    'Bhadrakali Temple': { lat: 17.994400, lng: 79.574600 },
    'Ramappa Temple, Palampet': { lat: 18.259200, lng: 79.943100 },
    'Ramappa Temple': { lat: 18.259200, lng: 79.943100 },
    'Laknavaram Lake & Suspension Bridge': { lat: 18.156500, lng: 80.052800 },
    'Laknavaram Lake': { lat: 18.156500, lng: 80.052800 },
    'Pakhal Lake & Wildlife Sanctuary': { lat: 17.962500, lng: 79.992800 },
    'Pakhal Lake': { lat: 17.962500, lng: 79.992800 },
    'Medaram Sammakka Sarakka Temple': { lat: 18.283300, lng: 80.250000 },
    'Medaram Temple': { lat: 18.283300, lng: 80.250000 },
    'Kakatiya Zoological Park (Vana Vigyan)': { lat: 17.989200, lng: 79.562000 },
    'Kakatiya Zoological Park': { lat: 17.989200, lng: 79.562000 },
    'Kakatiya University': { lat: 18.032600, lng: 79.544100 },
    'Thousand Pillar Temple': { lat: 18.004100, lng: 79.574200 },
    'MGM Hospital': { lat: 17.995000, lng: 79.593500 },
    'Waddepally Lake': { lat: 18.016200, lng: 79.536400 },
    'Jangaon': { lat: 17.721400, lng: 79.162300 },
    'Khammam': { lat: 17.247300, lng: 80.151400 },
    'Kaleshwaram': { lat: 18.814400, lng: 79.907800 },
    'HITEC City / Financial District, Hyderabad': { lat: 17.443500, lng: 78.377200 },
    'HITEC City': { lat: 17.443500, lng: 78.377200 },
    'Hyderabad': { lat: 17.385044, lng: 78.486671 },
    'Hyderabad Airport': { lat: 17.240300, lng: 78.429400 },
    'Secunderabad': { lat: 17.434400, lng: 78.501100 },
    'Karimnagar': { lat: 18.438600, lng: 79.128800 },
    'Vijayawada': { lat: 16.506174, lng: 80.648015 },
    'Bengaluru': { lat: 12.971598, lng: 77.594566 },
    'Chennai': { lat: 13.082680, lng: 80.270718 },
    'Mumbai': { lat: 19.076090, lng: 72.877426 },
    'Delhi': { lat: 28.613939, lng: 77.209021 }
};

function quickDestinationPreset(dest) {
    const destInput = document.getElementById('gmaps-dest-input');
    if (destInput) destInput.value = dest;
    currentDestination = dest;
    currentDestinationPlaceId = null;

    if (PRESET_COORDINATES[dest]) {
        currentDestinationCoords = PRESET_COORDINATES[dest];
    } else {
        // Search by keyword in case destination string has suffix/prefix
        const lower = dest.toLowerCase();
        let matchedCoord = null;
        for (const [key, coords] of Object.entries(PRESET_COORDINATES)) {
            if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
                matchedCoord = coords;
                break;
            }
        }
        currentDestinationCoords = matchedCoord;
    }

    calculateAndDisplayRoutes();
}

function searchFromMapBox() {
    const input = document.getElementById('gmaps-search-along');
    if (input && input.value.trim()) {
        quickDestinationPreset(input.value.trim());
    }
}

// 10. Travel Mode Switcher
function setTravelMode(mode) {
    currentTravelMode = mode;
    document.querySelectorAll('.gmaps-mode-btn').forEach(btn => btn.classList.remove('active'));
    const btn = document.querySelector(`.gmaps-mode-btn[data-mode="${mode}"]`);
    if (btn) btn.classList.add('active');
    calculateAndDisplayRoutes();
}

function getTravelModeIcon(mode) {
    if (mode === 'TWO_WHEELER') return 'fa-motorcycle';
    if (mode === 'TRANSIT') return 'fa-bus';
    if (mode === 'WALK') return 'fa-person-walking';
    if (mode === 'BICYCLE') return 'fa-bicycle';
    return 'fa-car';
}

function formatDuration(mins) {
    if (mins >= 60) {
        const h = Math.floor(mins / 60);
        const m = Math.round(mins % 60);
        return `${h}h ${m}m`;
    }
    return `${Math.round(mins)} min`;
}

// 11. Periodic Traffic Refresh & Alerts
function refreshCommuteRoutesPeriodically() {
    console.log("[SmartRoute] Checking 2-min live traffic updates...");
    calculateAndDisplayRoutes(true);
}

function showTrafficUpdateNotification(newBestRoute) {
    const alertBox = document.getElementById('traffic-update-alert');
    const msg = document.getElementById('traffic-alert-message');
    if (alertBox && msg) {
        msg.innerText = `A faster route is available: ${newBestRoute.routeName} (${Math.round(newBestRoute.estimatedTimeMins)} mins).`;
        alertBox.classList.remove('d-none');
    }
}

function switchToFasterRoute() {
    const alertBox = document.getElementById('traffic-update-alert');
    if (alertBox) alertBox.classList.add('d-none');
    if (lastRefreshedRouteData && lastRefreshedRouteData.length > 0) {
        selectRoute(lastRefreshedRouteData[0].routeId);
    }
}

// 12. Toggle Satellite / Roadmap & Traffic Layers
function toggleMapType() {
    isSatelliteMode = !isSatelliteMode;
    const thumbImg = document.getElementById('layer-thumb-img');
    const thumbLabel = document.getElementById('layer-thumb-label');

    if (isGoogleMapsLoaded && googleMap) {
        googleMap.setMapTypeId(isSatelliteMode ? 'hybrid' : 'roadmap');
    } else if (leafletMap) {
        if (isSatelliteMode) {
            leafletMap.removeLayer(leafletTileRoad);
            leafletMap.addLayer(leafletTileSat);
        } else {
            leafletMap.removeLayer(leafletTileSat);
            leafletMap.addLayer(leafletTileRoad);
        }
    }

    if (thumbImg) {
        thumbImg.src = isSatelliteMode
            ? 'https://maps.gstatic.com/tactile/imagery/roadmap/1x/roadmap_tile_64x64.png'
            : 'https://maps.gstatic.com/tactile/imagery/satellite/1x/satellite_tile_64x64.png';
    }
    if (thumbLabel) {
        thumbLabel.innerText = isSatelliteMode ? 'Roadmap' : 'Satellite';
    }
}

function toggleTrafficLayer() {
    isTrafficLayerActive = !isTrafficLayerActive;
    const btn = document.getElementById('btn-toggle-traffic-layer');
    if (btn) btn.classList.toggle('active', isTrafficLayerActive);

    if (isGoogleMapsLoaded && googleMap && googleTrafficLayer) {
        googleTrafficLayer.setMap(isTrafficLayerActive ? googleMap : null);
    }

    if (leafletMap && leafletTrafficTileRoad) {
        if (isTrafficLayerActive) {
            leafletTrafficTileRoad.addTo(leafletMap);
        } else {
            leafletMap.removeLayer(leafletTrafficTileRoad);
        }
    }
}

function toggleFullscreenMap() {
    const container = document.querySelector('.gmaps-viewport-container');
    if (!container) return;
    if (!document.fullscreenElement) {
        container.requestFullscreen().catch(err => alert("Fullscreen error: " + err.message));
    } else {
        document.exitFullscreen();
    }
}

// 13. Recent Searches & Frequent Destinations API
async function fetchRecentSearches() {
    try {
        const res = await fetch('/api/places/recent');
        if (res.ok) {
            const data = await res.json();
            renderRecentSearches(data.recentSearches || []);
            renderFrequentDestinations(data.frequentDestinations || []);
        }
    } catch (e) {
        console.warn("Recent searches fallback:", e);
    }
}

function renderRecentSearches(recents) {
    const list = document.getElementById('recent-searches-list');
    if (!list) return;

    if (recents.length === 0) {
        list.innerHTML = '<div class="p-4 text-center text-muted">No recent searches yet. Search for any location in India to get started!</div>';
        return;
    }

    list.innerHTML = '';
    recents.forEach(r => {
        const div = document.createElement('a');
        div.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3';
        div.href = '#';
        div.onclick = (e) => {
            e.preventDefault();
            switchToPlannerTab();
            quickDestinationPreset(r.placeName);
        };
        div.innerHTML = `
            <div>
                <h6 class="mb-0 fw-bold text-dark"><i class="fa-solid fa-clock-rotate-left me-2 text-info"></i> ${r.placeName}</h6>
                <small class="text-muted">Searched: ${new Date(r.searchedAt).toLocaleDateString()}</small>
            </div>
            <span class="btn btn-sm btn-outline-primary">Route Now <i class="fa-solid fa-chevron-right ms-1"></i></span>
        `;
        list.appendChild(div);
    });
}

function renderFrequentDestinations(frequents) {
    const list = document.getElementById('frequent-destinations-list');
    if (!list) return;

    if (frequents.length === 0) {
        list.innerHTML = '<div class="p-4 text-center text-muted">Frequent destinations appear here automatically based on your commute history.</div>';
        return;
    }

    list.innerHTML = '';
    frequents.forEach(f => {
        const div = document.createElement('a');
        div.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3';
        div.href = '#';
        div.onclick = (e) => {
            e.preventDefault();
            switchToPlannerTab();
            quickDestinationPreset(f.placeName);
        };
        div.innerHTML = `
            <div>
                <h6 class="mb-0 fw-bold text-dark"><i class="fa-solid fa-chart-line me-2 text-primary"></i> ${f.placeName}</h6>
                <small class="text-muted">Used ${f.count} times</small>
            </div>
            <span class="badge bg-primary-subtle text-primary rounded-pill">Top Destination</span>
        `;
        list.appendChild(div);
    });
}

async function clearRecentSearchesHistory() {
    if (!confirm("Clear all your recent search history?")) return;
    try {
        const res = await fetch('/api/places/recent', { method: 'DELETE' });
        if (res.ok) {
            fetchRecentSearches();
        }
    } catch (e) {
        console.warn("Could not clear recent searches:", e);
    }
}

// 14. Saved Places API
async function fetchUserSavedPlaces() {
    try {
        const res = await fetch('/api/places/saved');
        if (res.ok) {
            const places = await res.json();
            renderSavedPlaces(places);
        }
    } catch (e) {
        console.warn("Saved places fallback:", e);
    }
}

function renderSavedPlaces(places) {
    const list = document.getElementById('saved-places-list');
    if (!list) return;

    if (places.length === 0) {
        list.innerHTML = '<div class="p-4 text-center text-muted">No saved places yet. Add your Home, Hostel, Department or Office!</div>';
        return;
    }

    list.innerHTML = '';
    places.forEach(p => {
        const div = document.createElement('div');
        div.className = 'list-group-item d-flex justify-content-between align-items-center py-3';
        div.innerHTML = `
            <div>
                <h6 class="mb-1 fw-bold text-dark"><i class="fa-solid fa-bookmark me-2 text-warning"></i> ${p.name}</h6>
                <small class="text-muted">${p.address || 'Saved location'}</small>
            </div>
            <div class="d-flex gap-2">
                <button class="btn btn-sm btn-outline-primary" onclick="switchToPlannerTab(); quickDestinationPreset('${p.address || p.name}')">
                    Route
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteSavedPlace(${p.id})">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        `;
        list.appendChild(div);
    });
}

async function handleSavePlaceSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('save-place-name').value.trim();
    const address = document.getElementById('save-place-address').value.trim();

    try {
        const res = await fetch('/api/places/saved', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name, address: address })
        });
        if (res.ok) {
            document.getElementById('save-place-name').value = '';
            document.getElementById('save-place-address').value = '';
            fetchUserSavedPlaces();
            alert(`✅ Saved "${name}" successfully!`);
        }
    } catch (err) {
        console.error("Save place error:", err);
    }
}

async function deleteSavedPlace(id) {
    try {
        const res = await fetch(`/api/places/saved/${id}`, { method: 'DELETE' });
        if (res.ok) fetchUserSavedPlaces();
    } catch (e) {
        console.warn("Delete place error:", e);
    }
}

// 15. Real-Time Google Live Traffic & Heatmap Module
function getTrafficStatus(route) {
    if (!route) return "NORMAL";
    const lvl = (route.trafficLevel || '').toUpperCase();
    if (lvl.includes("HEAVY") || lvl.includes("JAM") || lvl.includes("CRITICAL")) return "HEAVY";
    if (lvl.includes("MODERATE") || lvl.includes("SLOW")) return "MODERATE";
    return "NORMAL";
}

function initTrafficHeatmap() {
    const container = document.getElementById('traffic-heatmap-container');
    if (!container) return;

    if (isGoogleMapsLoaded && window.google && window.google.maps) {
        initGoogleLiveTrafficMap();
    } else {
        initLeafletLiveTrafficMap();
    }

    // Refresh live status cards & start periodic 60s timer
    updateLiveTrafficStatusPanel();
    setupLiveTrafficRefreshTimer();
}

function initGoogleLiveTrafficMap() {
    const container = document.getElementById('traffic-heatmap-container');
    if (!container) return;

    // Clean up any Leaflet instance on this container
    if (liveTrafficLeafletMap) {
        liveTrafficLeafletMap.remove();
        liveTrafficLeafletMap = null;
    }

    if (!liveTrafficGoogleMap) {
        liveTrafficGoogleMap = new google.maps.Map(container, {
            center: currentOriginCoords || SRU_DEFAULT_COORDS,
            zoom: 12,
            mapTypeId: 'roadmap',
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: true,
            streetViewControl: false,
            fullscreenControl: true
        });

        // Initialize Official Google Maps TrafficLayer
        liveTrafficLayer = new google.maps.TrafficLayer();
        if (isLiveTrafficLayerOn && liveTrafficMode === 'LIVE') {
            liveTrafficLayer.setMap(liveTrafficGoogleMap);
        }

        // Add campus origin marker
        new google.maps.Marker({
            position: currentOriginCoords || SRU_DEFAULT_COORDS,
            map: liveTrafficGoogleMap,
            title: "SR University Commute Hub",
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: "#1a73e8",
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 2.5
            }
        });
    } else {
        google.maps.event.trigger(liveTrafficGoogleMap, 'resize');
    }
}

function initLeafletLiveTrafficMap() {
    const container = document.getElementById('traffic-heatmap-container');
    if (!container || liveTrafficLeafletMap) return;

    liveTrafficLeafletMap = L.map('traffic-heatmap-container', {
        zoomControl: true
    }).setView([SRU_DEFAULT_COORDS.lat, SRU_DEFAULT_COORDS.lng], 12);

    liveTrafficLeafletTileRoad = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        maxNativeZoom: 19,
        detectRetina: true,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '&copy; Google Maps'
    }).addTo(liveTrafficLeafletMap);

    // Google Traffic Overlay Tile Layer
    liveTrafficLeafletTrafficLayer = L.tileLayer('https://{s}.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        maxNativeZoom: 19,
        detectRetina: true,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        opacity: 0.90,
        attribution: 'Traffic &copy; Google Maps'
    });

    if (isLiveTrafficLayerOn && liveTrafficMode === 'LIVE') {
        liveTrafficLeafletTrafficLayer.addTo(liveTrafficLeafletMap);
    }
}

// Traffic Layer Toggle Switch (ON / OFF)
function toggleLiveTrafficLayerSwitch(isOn) {
    isLiveTrafficLayerOn = isOn;
    const label = document.getElementById('traffic-layer-switch-label');
    if (label) {
        label.innerText = isOn ? "🚦 Live Traffic [ ON ]" : "🚦 Live Traffic [ OFF ]";
    }

    if (liveTrafficMode === 'LIVE') {
        if (liveTrafficGoogleMap && liveTrafficLayer) {
            liveTrafficLayer.setMap(isOn ? liveTrafficGoogleMap : null);
        }
        if (liveTrafficLeafletMap && liveTrafficLeafletTrafficLayer) {
            if (isOn) {
                liveTrafficLeafletTrafficLayer.addTo(liveTrafficLeafletMap);
            } else {
                liveTrafficLeafletMap.removeLayer(liveTrafficLeafletTrafficLayer);
            }
        }
    }
}

// Switch Mode: LIVE TRAFFIC vs AI / HISTORICAL
function setTrafficMode(mode) {
    liveTrafficMode = mode;
    const btnLive = document.getElementById('btn-mode-live');
    const btnAi = document.getElementById('btn-mode-ai');
    const legendEl = document.getElementById('live-traffic-legend');
    const aiBanner = document.getElementById('ai-mode-disclaimer-banner');
    const sourceBadge = document.getElementById('traffic-source-badge');
    const titleEl = document.getElementById('traffic-map-card-title');

    if (mode === 'LIVE') {
        if (btnLive) { btnLive.classList.add('active', 'btn-primary'); btnLive.classList.remove('btn-outline-primary'); }
        if (btnAi) { btnAi.classList.remove('active', 'btn-secondary'); btnAi.classList.add('btn-outline-secondary'); }
        if (legendEl) legendEl.classList.remove('d-none');
        if (aiBanner) aiBanner.classList.add('d-none');
        if (sourceBadge) {
            sourceBadge.innerText = "Google Maps Platform";
            sourceBadge.className = "badge bg-primary-subtle text-primary border border-primary-subtle";
        }
        if (titleEl) titleEl.innerText = "Real-Time Google Traffic Layer";

        // Remove historical overlays
        clearHistoricalCircles();

        // Enable Google Traffic Layer
        if (liveTrafficGoogleMap && liveTrafficLayer && isLiveTrafficLayerOn) {
            liveTrafficLayer.setMap(liveTrafficGoogleMap);
        }
        if (liveTrafficLeafletMap && liveTrafficLeafletTrafficLayer && isLiveTrafficLayerOn) {
            liveTrafficLeafletTrafficLayer.addTo(liveTrafficLeafletMap);
        }
    } else {
        // AI / HISTORICAL Mode
        if (btnAi) { btnAi.classList.add('active', 'btn-secondary'); btnAi.classList.remove('btn-outline-secondary'); }
        if (btnLive) { btnLive.classList.remove('active', 'btn-primary'); btnLive.classList.add('btn-outline-primary'); }
        if (legendEl) legendEl.classList.add('d-none');
        if (aiBanner) aiBanner.classList.remove('d-none');
        if (sourceBadge) {
            sourceBadge.innerText = "SR University Smart Route AI";
            sourceBadge.className = "badge bg-warning-subtle text-dark border border-warning-subtle";
        }
        if (titleEl) titleEl.innerText = "Historical AI Traffic Congestion Model";

        // Turn off live Google traffic layer
        if (liveTrafficGoogleMap && liveTrafficLayer) {
            liveTrafficLayer.setMap(null);
        }
        if (liveTrafficLeafletMap && liveTrafficLeafletTrafficLayer) {
            liveTrafficLeafletMap.removeLayer(liveTrafficLeafletTrafficLayer);
        }

        // Render clearly labeled simulated/historical ML analytics circles
        renderHistoricalHeatmapData();
    }
}

function clearHistoricalCircles() {
    if (liveTrafficHistoricalCircles && liveTrafficHistoricalCircles.length > 0) {
        liveTrafficHistoricalCircles.forEach(c => {
            if (c.setMap) c.setMap(null);
            else if (c.remove) c.remove();
        });
        liveTrafficHistoricalCircles = [];
    }
}

function renderHistoricalHeatmapData() {
    clearHistoricalCircles();

    // Clearly labeled historical/simulated data points for ML Commute Analysis
    const historicalZones = [
        { lat: 18.090293, lng: 79.469111, rad: 400, color: '#1a73e8', name: 'SR University Campus (Historical Peak Commute)' },
        { lat: 18.0677, lng: 79.5215, rad: 500, color: '#188038', name: 'NH 563 Expressway (Historical ML Average: 58 km/h)' },
        { lat: 18.0518, lng: 79.5311, rad: 500, color: '#f29900', name: 'Hasanparthy Chowrasta (Historical Evening Congestion)' },
        { lat: 18.0160, lng: 79.5540, rad: 600, color: '#f29900', name: 'Naimnagar Chowrasta (Historical School-Hour Congestion)' },
        { lat: 18.0030, lng: 79.5670, rad: 700, color: '#d93025', name: 'Hanamkonda Bus Stand Junction (Historical Peak Bottleneck)' },
        { lat: 17.9749, lng: 79.5111, rad: 550, color: '#188038', name: 'Kazipet Station Road (Historical Off-Peak Smooth)' },
        { lat: 17.9731, lng: 79.6055, rad: 650, color: '#f29900', name: 'Warangal Station Chowrasta (Historical Moderate Queue)' }
    ];

    if (liveTrafficGoogleMap && window.google && window.google.maps) {
        historicalZones.forEach(z => {
            const circle = new google.maps.Circle({
                map: liveTrafficGoogleMap,
                center: { lat: z.lat, lng: z.lng },
                radius: z.rad,
                fillColor: z.color,
                fillOpacity: 0.35,
                strokeColor: z.color,
                strokeWeight: 1.5
            });
            const info = new google.maps.InfoWindow({
                content: `<div style="font-family:Inter; font-size:12px;"><b>[Simulated / Historical Data]</b><br>${z.name}</div>`
            });
            circle.addListener('click', (ev) => {
                info.setPosition(ev.latLng);
                info.open(liveTrafficGoogleMap);
            });
            liveTrafficHistoricalCircles.push(circle);
        });
    } else if (liveTrafficLeafletMap) {
        historicalZones.forEach(z => {
            const c = L.circle([z.lat, z.lng], {
                color: z.color,
                fillColor: z.color,
                fillOpacity: 0.35,
                radius: z.rad
            }).addTo(liveTrafficLeafletMap).bindPopup(`<b>[Simulated / Historical Data]</b><br>${z.name}`);
            liveTrafficHistoricalCircles.push(c);
        });
    }
}

// India-Wide Location Search on Traffic Page
function executeTrafficLocationSearch() {
    const input = document.getElementById('live-traffic-search-input');
    if (!input || !input.value.trim()) return;
    const query = input.value.trim();

    if (isGoogleMapsLoaded && window.google && window.google.maps && window.google.maps.Geocoder) {
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ address: query, componentRestrictions: { country: 'in' } }, (results, status) => {
            if (status === 'OK' && results && results[0] && results[0].geometry) {
                const loc = results[0].geometry.location;
                panTrafficMapToLatLng(loc.lat(), loc.lng(), results[0].formatted_address || query);
            } else {
                searchTrafficLocationFallback(query);
            }
        });
    } else {
        searchTrafficLocationFallback(query);
    }
}

async function searchTrafficLocationFallback(query) {
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=1`);
        if (res.ok) {
            const data = await res.json();
            if (data && data.length > 0) {
                const lat = parseFloat(data[0].lat);
                const lng = parseFloat(data[0].lon);
                panTrafficMapToLatLng(lat, lng, data[0].display_name);
                return;
            }
        }
    } catch (e) {
        console.warn("Geocode fallback error:", e);
    }
    alert(`Could not find location "${query}". Please verify spelling.`);
}

function panTrafficMapToLatLng(lat, lng, name) {
    const vpInfo = document.getElementById('traffic-viewport-info');
    const areaEl = document.getElementById('lt-current-area');
    if (vpInfo) vpInfo.innerText = name ? `Viewing: ${name.split(',')[0]}` : "Coverage: India-Wide";
    if (areaEl) areaEl.innerText = name ? name.split(',')[0] : "Current Viewport";

    if (liveTrafficGoogleMap) {
        liveTrafficGoogleMap.panTo({ lat: lat, lng: lng });
        liveTrafficGoogleMap.setZoom(13);
    }
    if (liveTrafficLeafletMap) {
        liveTrafficLeafletMap.setView([lat, lng], 13);
    }
}

function panToUserLocationLiveTraffic() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
    }
    navigator.geolocation.getCurrentPosition(
        pos => {
            panTrafficMapToLatLng(pos.coords.latitude, pos.coords.longitude, "Your Location");
        },
        err => {
            alert("Could not retrieve current location: " + err.message);
        },
        { enableHighAccuracy: true, timeout: 8000 }
    );
}

// Real-Time Traffic Status Panel & Analytics
function updateLiveTrafficStatusPanel() {
    const areaEl = document.getElementById('lt-current-area');
    const condEl = document.getElementById('lt-overall-condition');
    const routeEl = document.getElementById('lt-active-route');
    const etaEl = document.getElementById('lt-route-eta');
    const delayEl = document.getElementById('lt-route-delay');
    const distEl = document.getElementById('lt-route-distance');
    const trendBox = document.getElementById('lt-traffic-trend-box');
    const trendText = document.getElementById('lt-traffic-trend-text');

    const segNormal = document.getElementById('lt-seg-normal');
    const segSlow = document.getElementById('lt-seg-slow');
    const segHeavy = document.getElementById('lt-seg-heavy');

    const activeRoute = (currentRoutes && currentRoutes.length > 0)
        ? (currentRoutes.find(r => r.routeId === selectedRouteId) || currentRoutes[0])
        : null;

    if (activeRoute) {
        const trafficStat = getTrafficStatus(activeRoute);
        const delayMins = Math.round(activeRoute.delayMins || 0);

        if (areaEl) areaEl.innerText = (currentDestination && currentDestination.split(',')[0]) || "Hanamkonda / Warangal";
        if (routeEl) routeEl.innerText = `${(currentOrigin || 'SR University').split(',')[0]} → ${(currentDestination || 'Hanamkonda').split(',')[0]}`;
        if (etaEl) etaEl.innerText = activeRoute.eta || `${Math.round(activeRoute.estimatedTimeMins || 25)} min`;
        if (delayEl) delayEl.innerText = delayMins > 0 ? `+${delayMins} min` : "Zero delay";
        if (distEl) distEl.innerText = `${activeRoute.distanceKm || '--'} km`;

        if (condEl) {
            if (trafficStat === 'HEAVY') {
                condEl.innerHTML = '<span class="badge bg-danger px-2 py-1">HEAVY / CONGESTED</span>';
            } else if (trafficStat === 'MODERATE') {
                condEl.innerHTML = '<span class="badge bg-warning text-dark px-2 py-1">MODERATE</span>';
            } else {
                condEl.innerHTML = '<span class="badge bg-success px-2 py-1">NORMAL (LOW)</span>';
            }
        }

        // Segments derivation from real traffic data
        let nSegments = 0;
        let sSegments = 0;
        let hSegments = 0;

        if (activeRoute.navigationSteps && activeRoute.navigationSteps.length > 0) {
            activeRoute.navigationSteps.forEach(s => {
                const stepText = (s.instruction || '').toLowerCase();
                if (stepText.includes('congest') || stepText.includes('heavy') || stepText.includes('slow')) {
                    hSegments++;
                } else if (stepText.includes('moderate') || stepText.includes('delay')) {
                    sSegments++;
                } else {
                    nSegments++;
                }
            });
        }

        // If no explicit steps, calculate based on delay ratio
        if (nSegments + sSegments + hSegments === 0) {
            const totalEstimatedSegments = Math.max(3, Math.round((activeRoute.distanceKm || 12) / 2));
            if (trafficStat === 'HEAVY') {
                hSegments = Math.max(1, Math.round(totalEstimatedSegments * 0.4));
                sSegments = Math.max(1, Math.round(totalEstimatedSegments * 0.3));
                nSegments = Math.max(1, totalEstimatedSegments - hSegments - sSegments);
            } else if (trafficStat === 'MODERATE') {
                sSegments = Math.max(1, Math.round(totalEstimatedSegments * 0.35));
                nSegments = Math.max(1, totalEstimatedSegments - sSegments);
            } else {
                nSegments = totalEstimatedSegments;
            }
        }

        if (segNormal) segNormal.innerText = nSegments;
        if (segSlow) segSlow.innerText = sSegments;
        if (segHeavy) segHeavy.innerText = hSegments;

        // Traffic Trend Comparison
        if (previousRouteDelayMins !== null && trendBox && trendText) {
            const diff = delayMins - previousRouteDelayMins;
            if (diff > 1) {
                trendBox.className = "p-2 rounded border border-danger bg-danger-subtle text-danger small d-flex align-items-center gap-2";
                trendText.innerHTML = `⚠️ Traffic increased on active corridor (+${diff} min delay)`;
            } else if (diff < -1) {
                trendBox.className = "p-2 rounded border border-success bg-success-subtle text-success small d-flex align-items-center gap-2";
                trendText.innerHTML = `✓ Traffic improved on active corridor (${Math.abs(diff)} min faster)`;
            } else {
                trendBox.className = "p-2 rounded border border-success bg-success-subtle text-success small d-flex align-items-center gap-2";
                trendText.innerHTML = `✓ Traffic flow is stable (${delayMins > 0 ? '+' + delayMins + 'm' : 'smooth flow'})`;
            }
        }
        previousRouteDelayMins = delayMins;
    } else {
        if (segNormal) segNormal.innerText = "--";
        if (segSlow) segSlow.innerText = "--";
        if (segHeavy) segHeavy.innerText = "--";
    }

    renderRealTrafficCorridorFeeds();
}

function renderRealTrafficCorridorFeeds() {
    const list = document.getElementById('live-traffic-status-list');
    if (!list) return;

    list.innerHTML = '';

    // Render from active routes or genuine backend telemetry
    if (currentRoutes && currentRoutes.length > 0) {
        currentRoutes.forEach((r, idx) => {
            const trafficStat = getTrafficStatus(r);
            let badgeClass = 'bg-success';
            if (trafficStat === 'MODERATE') badgeClass = 'bg-warning text-dark';
            if (trafficStat === 'HEAVY') badgeClass = 'bg-danger';

            const div = document.createElement('div');
            div.className = 'list-group-item d-flex justify-content-between align-items-center py-2 px-3';
            div.innerHTML = `
                <div class="text-truncate me-2">
                    <div class="fw-bold text-dark small text-truncate">${r.routeName || r.primaryRoad}</div>
                    <div class="text-muted" style="font-size:0.7rem;">
                        ETA: <b>${r.eta || '--'}</b> &bull; ${r.distanceKm} km &bull; ${r.delayMins > 0 ? '+' + Math.round(r.delayMins) + 'm delay' : 'Smooth'}
                    </div>
                </div>
                <span class="badge ${badgeClass} text-nowrap">${trafficStat}</span>
            `;
            list.appendChild(div);
        });
    } else {
        list.innerHTML = '<div class="p-3 text-center text-muted small">No active corridor selected. Plan a route in Route Planner to track road status.</div>';
    }
}

// 60-second Periodic Refresh
function setupLiveTrafficRefreshTimer() {
    if (liveTrafficRefreshTimer) clearInterval(liveTrafficRefreshTimer);
    liveTrafficRefreshTimer = setInterval(() => {
        refreshLiveTrafficModule(false);
    }, TRAFFIC_REFRESH_INTERVAL_MS);
}

async function refreshLiveTrafficModule(manual = false) {
    const now = new Date();
    lastTrafficRefreshTime = now;
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const badge = document.getElementById('live-traffic-last-updated');
    if (badge) badge.innerText = `Updated: ${timeStr}`;

    // 1. Refresh Google Traffic Layer Viewport
    if (liveTrafficGoogleMap) {
        google.maps.event.trigger(liveTrafficGoogleMap, 'resize');
        if (liveTrafficLayer && isLiveTrafficLayerOn && liveTrafficMode === 'LIVE') {
            liveTrafficLayer.setMap(null);
            liveTrafficLayer.setMap(liveTrafficGoogleMap);
        }
    }

    // 2. Recalculate current route if active
    if (currentDestination) {
        await calculateAndDisplayRoutes(true);
    }

    // 3. Update status panel
    updateLiveTrafficStatusPanel();
}


// 16. Commute History API
async function fetchCommuteHistory() {
    try {
        const res = await fetch('/api/routes/history');
        if (res.ok) {
            const history = await res.json();
            renderRouteHistoryTable(history);
        }
    } catch (e) {
        console.warn("Commute history fallback:", e);
    }
}

function renderRouteHistoryTable(history) {
    const tbody = document.getElementById('route-history-table-body');
    if (!tbody) return;

    if (history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No commute history logged yet.</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    history.forEach(h => {
        const dateStr = h.createdAt ? new Date(h.createdAt).toLocaleString() : 'Recent';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="small text-muted">${dateStr}</td>
            <td class="fw-semibold text-dark">${h.source || 'SR University'}</td>
            <td class="fw-bold text-primary">${h.destination}</td>
            <td>${h.distance || '--'} km</td>
            <td>${h.duration ? Math.round(h.duration) + 'm' : '--'}</td>
            <td class="fw-bold text-success">${h.trafficDuration ? Math.round(h.trafficDuration) + 'm' : '--'}</td>
            <td><span class="badge bg-success-subtle text-success">Recommended</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// 17. Stakeholder SSO Profile
async function fetchStakeholderProfile() {
    try {
        const res = await fetch('/api/user/profile');
        if (res.ok) {
            const user = await res.json();
            const el = document.getElementById('header-user-display');
            if (el && user.name) {
                el.innerText = `${user.name} (${user.role || 'Professor'}, ${user.department || 'CSE'})`;
            }
        }
    } catch (e) {
        console.warn("Profile fetch error:", e);
    }
}

// 18. Modals: API Key & User Preferences
function openApiKeyModal() {
    const input = document.getElementById('modal-api-key-input');
    if (input) input.value = gmapsApiKey;
    const modal = new bootstrap.Modal(document.getElementById('apiKeyModal'));
    modal.show();
}

function saveApiKeyFromModal() {
    const input = document.getElementById('modal-api-key-input');
    const val = input ? input.value.trim() : "";
    if (!val) {
        clearApiKeyFromModal();
        return;
    }
    if (!isLikelyGoogleApiKey(val)) {
        alert("⚠️ Invalid Google Maps API Key Format!\n\nStandard Google Maps API keys start with 'AIzaSy...' and are 39 characters long.\n\nThe key entered does not match Google's format.\n\nPlease obtain your API key from Google Cloud Console > APIs & Services > Credentials.\n\nIn the meantime, interactive OpenStreetMap & Leaflet mode remains active and operational.");
        return;
    }
    gmapsApiKey = val;
    localStorage.setItem('sraap_gmaps_api_key', gmapsApiKey);
    updateApiKeyBadge(true);
    loadGoogleMapsJavaScriptApi(gmapsApiKey);
    bootstrap.Modal.getInstance(document.getElementById('apiKeyModal')).hide();
    setTimeout(() => {
        calculateAndDisplayRoutes();
    }, 800);
    alert("Google Maps API Key applied & saved! Initializing official Google Maps engine.");
}

function clearApiKeyFromModal() {
    localStorage.removeItem('sraap_gmaps_api_key');
    gmapsApiKey = "";
    isGoogleMapsLoaded = false;
    const input = document.getElementById('modal-api-key-input');
    if (input) input.value = "";
    
    // Clear Google map instance and re-render Leaflet
    const container = document.getElementById('google-map-viewport');
    if (container) container.innerHTML = "";
    googleMap = null;
    
    updateApiKeyBadge(false);
    initLeafletGoogleStyledMap();
    if (leafletMap) {
        setTimeout(() => leafletMap.invalidateSize(), 200);
    }
    calculateAndDisplayRoutes();
    
    const modalEl = document.getElementById('apiKeyModal');
    if (modalEl) {
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();
    }
    alert("API Key cleared. Restored interactive OpenStreetMap / Leaflet engine.");
}

function toggleRoutePreferencesModal() {
    const avoidTollsEl = document.getElementById('pref-avoid-tolls');
    const avoidHighwaysEl = document.getElementById('pref-avoid-highways');
    const avoidFerriesEl = document.getElementById('pref-avoid-ferries');
    const modeEl = document.getElementById('pref-travel-mode');
    const prefEl = document.getElementById('pref-route-type');

    if (avoidTollsEl) avoidTollsEl.checked = avoidTolls;
    if (avoidHighwaysEl) avoidHighwaysEl.checked = avoidHighways;
    if (avoidFerriesEl) avoidFerriesEl.checked = avoidFerries;
    if (modeEl) modeEl.value = currentTravelMode;
    if (prefEl) prefEl.value = currentRoutePreference;

    const modal = new bootstrap.Modal(document.getElementById('routeOptionsModal'));
    modal.show();
}

function saveUserPreferencesModal() {
    const avoidTollsEl = document.getElementById('pref-avoid-tolls');
    const avoidHighwaysEl = document.getElementById('pref-avoid-highways');
    const avoidFerriesEl = document.getElementById('pref-avoid-ferries');
    const modeEl = document.getElementById('pref-travel-mode');
    const prefEl = document.getElementById('pref-route-type');

    if (avoidTollsEl) avoidTolls = avoidTollsEl.checked;
    if (avoidHighwaysEl) avoidHighways = avoidHighwaysEl.checked;
    if (avoidFerriesEl) avoidFerries = avoidFerriesEl.checked;
    if (modeEl && modeEl.value) {
        currentTravelMode = modeEl.value;
        // Also update travel mode tab pills
        document.querySelectorAll('.gmaps-mode-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-mode') === currentTravelMode);
        });
    }
    if (prefEl && prefEl.value) currentRoutePreference = prefEl.value;

    const modalEl = document.getElementById('routeOptionsModal');
    if (modalEl) {
        const bsModal = bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();
    }
    calculateAndDisplayRoutes();
}

// Route Comparison Modal (Demonstration & Detailed Comparison for Guide)
function openRouteComparisonModal() {
    const modalEl = document.getElementById('routeComparisonModal');
    if (!modalEl) return;

    const endpointsLabel = document.getElementById('modal-route-endpoints');
    const routesBadge = document.getElementById('modal-available-routes-badge');
    const tbody = document.getElementById('route-comparison-tbody');

    if (endpointsLabel) {
        endpointsLabel.innerHTML = `${escapeHtml(currentOrigin)} &rarr; ${escapeHtml(currentDestination)}`;
    }
    if (routesBadge) {
        routesBadge.innerText = `${currentRoutes.length} Available Route${currentRoutes.length !== 1 ? 's' : ''}`;
    }

    if (tbody) {
        if (!currentRoutes || currentRoutes.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No alternative routes currently calculated. Please plan a route first.</td></tr>`;
        } else {
            tbody.innerHTML = '';
            currentRoutes.forEach((r, idx) => {
                const isSelected = selectedRouteId ? (r.routeId === selectedRouteId) : (idx === 0);
                const tr = document.createElement('tr');
                if (isSelected) tr.className = 'route-table-row-selected';

                let trafficBadge = '<span class="badge bg-success">Low</span>';
                if (r.trafficLevel === 'MODERATE') trafficBadge = '<span class="badge bg-warning text-dark">Moderate</span>';
                if (r.trafficLevel === 'HEAVY' || r.trafficLevel === 'CRITICAL') trafficBadge = '<span class="badge bg-danger">Heavy</span>';

                const delayStr = r.delayMins > 0 ? `+${Math.round(r.delayMins)} min` : 'None';
                const tollsStr = r.tollInfo || 'No Tolls';

                tr.innerHTML = `
                    <td>
                        <div class="fw-bold">${idx === 0 ? '<span class="badge bg-success me-1">Recommended</span>' : ''}Route ${idx + 1}</div>
                        <small class="text-muted">${escapeHtml(r.primaryRoad || r.routeName)}</small>
                    </td>
                    <td class="text-center fw-bold text-primary">${Math.round(r.estimatedTimeMins)} min</td>
                    <td class="text-center">${r.distanceKm} km</td>
                    <td class="text-center">${trafficBadge}</td>
                    <td class="text-center text-danger fw-semibold">${delayStr}</td>
                    <td class="text-center small">${escapeHtml(tollsStr)}</td>
                    <td class="text-center"><span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-2 py-1">${r.routeScore || 90}/100</span></td>
                    <td class="text-center">
                        <button class="btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-primary'} rounded-pill px-3" onclick="selectRouteFromComparisonModal('${r.routeId}')">
                            ${isSelected ? '<i class="fa-solid fa-check me-1"></i> Selected' : 'Select Route'}
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    }

    const modal = new bootstrap.Modal(modalEl);
    modal.show();
}

function selectRouteFromComparisonModal(routeId) {
    selectRoute(routeId);
    const modalEl = document.getElementById('routeComparisonModal');
    if (modalEl) {
        const bsModal = bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();
    }
}

// Offcanvas Drawer Navigation Dispatcher
function navigateToDrawerItem(action) {
    // Close offcanvas drawer
    const drawerEl = document.getElementById('sruMainMenuDrawer');
    if (drawerEl) {
        const bsDrawer = bootstrap.Offcanvas.getInstance(drawerEl);
        if (bsDrawer) bsDrawer.hide();
    }

    if (action === 'dashboard') {
        switchToTab('dashboard-tab');
    } else if (action === 'routes') {
        switchToTab('routes-tab');
    } else if (action === 'alternative_routes') {
        switchToTab('routes-tab');
        setTimeout(() => openRouteComparisonModal(), 350);
    } else if (action === 'options') {
        setTimeout(() => toggleRoutePreferencesModal(), 350);
    } else if (action === 'traffic') {
        switchToTab('traffic-tab');
    } else if (action === 'recent') {
        switchToTab('recent-tab');
    } else if (action === 'saved') {
        switchToTab('saved-tab');
    } else if (action === 'analytics') {
        switchToTab('analytics-tab');
    } else if (action === 'history') {
        switchToTab('analytics-tab');
    } else if (action === 'ai') {
        switchToTab('dashboard-tab');
    } else if (action === 'navigation') {
        switchToTab('routes-tab');
        setTimeout(() => startNavigation(), 350);
    } else if (action === 'ride_apps') {
        setTimeout(() => openAppComparisonModal(), 350);
    } else if (action === 'settings') {
        setTimeout(() => openApiKeyModal(), 350);
    }
}

function switchToTab(tabId) {
    const tabBtn = document.getElementById(tabId);
    if (tabBtn) {
        const tab = new bootstrap.Tab(tabBtn);
        tab.show();
    }
}

function handleTabSwitch(tabId) {
    if (tabId === 'routes-tab') {
        setTimeout(() => {
            if (leafletMap) {
                leafletMap.invalidateSize();
                const selRoute = currentRoutes.find(r => String(r.routeId) === String(selectedRouteId)) || currentRoutes[0];
                if (selRoute) {
                    drawLeafletRoutesOnMap(selRoute);
                } else if (leafletActivePolyline) {
                    let groupBounds = leafletActivePolyline.getBounds();
                    leafletAltPolylines.forEach(p => {
                        if (p && typeof p.getBounds === 'function') {
                            const b = p.getBounds();
                            if (b && b.isValid && b.isValid()) groupBounds.extend(b);
                        }
                    });
                    if (groupBounds && groupBounds.isValid && groupBounds.isValid()) {
                        leafletMap.fitBounds(groupBounds, { padding: [50, 50], maxZoom: 15 });
                    }
                }
            }
            if (googleMap) {
                google.maps.event.trigger(googleMap, 'resize');
                const selRoute = currentRoutes.find(r => String(r.routeId) === String(selectedRouteId)) || currentRoutes[0];
                if (selRoute) drawGoogleRoutesOnMap(selRoute);
            }
        }, 200);
    } else if (tabId === 'traffic-tab') {
        setTimeout(() => {
            initTrafficHeatmap();
            if (liveTrafficGoogleMap) {
                google.maps.event.trigger(liveTrafficGoogleMap, 'resize');
            }
            if (liveTrafficLeafletMap) {
                liveTrafficLeafletMap.invalidateSize();
            }
        }, 200);
    }
}

function switchToPlannerTab() {
    switchToTab('routes-tab');
    handleTabSwitch('routes-tab');
}

// ============================================================================
// 12. Multi-Modal Commute Ways & Navigation
// ============================================================================
function openAppComparisonModal(routeId) {
    const modalEl = document.getElementById('appComparisonModal');
    if (!modalEl) return;

    let targetRoute = currentRoutes && currentRoutes.length > 0 ? currentRoutes[0] : null;
    if (routeId) {
        const found = currentRoutes.find(r => String(r.routeId) === String(routeId));
        if (found) targetRoute = found;
    } else if (selectedRouteId) {
        const found = currentRoutes.find(r => String(r.routeId) === String(selectedRouteId));
        if (found) targetRoute = found;
    }

    const endpointsLabel = document.getElementById('app-modal-endpoints');
    const statsLabel = document.getElementById('app-modal-route-stats');

    if (endpointsLabel) {
        endpointsLabel.innerHTML = `${escapeHtml(currentOrigin || "SR University")} &rarr; ${escapeHtml(currentDestination || "Destination")}`;
    }

    const distKm = targetRoute ? targetRoute.distanceKm : 16.4;
    const baseTimeMins = targetRoute ? targetRoute.estimatedTimeMins : 24.0;

    if (statsLabel) {
        statsLabel.innerHTML = `${distKm} km &bull; Approx ${Math.round(baseTimeMins)} min via ${escapeHtml(targetRoute ? (targetRoute.primaryRoad || targetRoute.routeName) : "Main Corridor")}`;
    }

    // Dynamic Fare & ETA Calculations based on Telangana / Warangal tariff structures
    // 1. Two-Wheeler: Base ₹25 + ₹6/km. Two-wheelers are 15-25% faster during peak traffic.
    const bikeFareMin = Math.round(25 + distKm * 5.5);
    const bikeFareMax = Math.round(30 + distKm * 7.5);
    const bikeTime = Math.max(8, Math.round(baseTimeMins * 0.82));

    // 2. Auto-Rickshaw (3-Wheeler): Base ₹35 + ₹12/km
    const autoFareMin = Math.round(35 + distKm * 11.0);
    const autoFareMax = Math.round(45 + distKm * 13.5);
    const autoTime = Math.max(12, Math.round(baseTimeMins * 0.95));

    // 3. Car / Taxi (4-Wheeler): Base ₹60 + ₹16/km
    const uberFareMin = Math.round(60 + distKm * 15.0);
    const uberFareMax = Math.round(90 + distKm * 18.5);
    const uberTime = Math.round(baseTimeMins * 1.05);

    // 4. Public Bus Transit: Flat city / regional fare tiers
    let busFareMin = 15;
    let busFareMax = 25;
    if (distKm > 25) {
        busFareMin = 35;
        busFareMax = 65;
    } else if (distKm > 60) {
        busFareMin = 85;
        busFareMax = 160;
    }
    const busTime = Math.round(baseTimeMins * 1.35 + 10);

    // Update UI values
    const bikeFareEl = document.getElementById('fare-bike');
    const bikeTimeEl = document.getElementById('time-bike');
    if (bikeFareEl) bikeFareEl.innerText = `₹${bikeFareMin} - ₹${bikeFareMax}`;
    if (bikeTimeEl) bikeTimeEl.innerText = `${bikeTime} min`;

    const autoFareEl = document.getElementById('fare-auto');
    const autoTimeEl = document.getElementById('time-auto');
    if (autoFareEl) autoFareEl.innerText = `₹${autoFareMin} - ₹${autoFareMax}`;
    if (autoTimeEl) autoTimeEl.innerText = `${autoTime} min`;

    const carFareEl = document.getElementById('fare-car');
    const carTimeEl = document.getElementById('time-car');
    if (carFareEl) carFareEl.innerText = `₹${uberFareMin} - ₹${uberFareMax}`;
    if (carTimeEl) carTimeEl.innerText = `${uberTime} min`;

    const busFareEl = document.getElementById('fare-bus');
    const busTimeEl = document.getElementById('time-bus');
    if (busFareEl) busFareEl.innerText = `₹${busFareMin} - ₹${busFareMax}`;
    if (busTimeEl) busTimeEl.innerText = `${busTime} min`;

    const modal = new bootstrap.Modal(modalEl);
    modal.show();
}

function launchApp(mode) {
    const origLat = currentOriginCoords ? currentOriginCoords.lat : SRU_DEFAULT_COORDS.lat;
    const origLng = currentOriginCoords ? currentOriginCoords.lng : SRU_DEFAULT_COORDS.lng;
    const destLat = currentDestinationCoords ? currentDestinationCoords.lat : 17.981880;
    const destLng = currentDestinationCoords ? currentDestinationCoords.lng : 79.522240;

    let travelModeParam = 'driving';
    if (mode === 'bike') {
        travelModeParam = 'two-wheeler';
    } else if (mode === 'transit') {
        travelModeParam = 'transit';
    } else if (mode === 'auto' || mode === 'car') {
        travelModeParam = 'driving';
    }

    const url = `https://www.google.com/maps/dir/?api=1&origin=${origLat},${origLng}&destination=${destLat},${destLng}&travelmode=${travelModeParam}`;
    window.open(url, '_blank', 'noopener,noreferrer');
}
