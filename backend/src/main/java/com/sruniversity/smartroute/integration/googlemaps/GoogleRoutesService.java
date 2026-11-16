package com.sruniversity.smartroute.integration.googlemaps;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class GoogleRoutesService {

    @Value("${google.maps.api.key:${GOOGLE_MAPS_API_KEY:}}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();

    public boolean isApiKeyAvailable() {
        return apiKey != null 
                && !apiKey.trim().isEmpty() 
                && !apiKey.contains("YOUR_API_KEY")
                && apiKey.trim().startsWith("AIza");
    }

    public String getApiKey() {
        return isApiKeyAvailable() ? apiKey.trim() : "";
    }

    /**
     * Calls official Google Routes API v2 (POST https://routes.googleapis.com/directions/v2:computeRoutes)
     * with TRAFFIC_AWARE_OPTIMAL routing preference, computeAlternativeRoutes = true,
     * and returns structured route definitions.
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> computeRoutes(String origin, Double originLat, Double originLng, String originPlaceId,
                                                   String destination, Double destLat, Double destLng, String destPlaceId,
                                                   boolean avoidTolls, boolean avoidHighways, boolean avoidFerries, String travelModeStr) {
        if (!isApiKeyAvailable()) {
            return Collections.emptyList();
        }

        try {
            String url = "https://routes.googleapis.com/directions/v2:computeRoutes";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-Goog-Api-Key", apiKey.trim());
            headers.set("X-Goog-FieldMask",
                    "routes.duration,routes.staticDuration,routes.distanceMeters," +
                    "routes.polyline.encodedPolyline,routes.description,routes.warnings," +
                    "routes.routeLabels,routes.localizedValues," +
                    "routes.travelAdvisory.tollInfo," +
                    "routes.legs.duration,routes.legs.staticDuration,routes.legs.distanceMeters," +
                    "routes.legs.steps.navigationInstruction,routes.legs.steps.localizedValues");

            Map<String, Object> body = new HashMap<>();

            // 1. Origin Waypoint
            Map<String, Object> originObj = new HashMap<>();
            if (originPlaceId != null && !originPlaceId.trim().isEmpty() && !originPlaceId.startsWith("fallback_")) {
                originObj.put("placeId", originPlaceId.trim());
            } else if (originLat != null && originLng != null) {
                originObj.put("location", Map.of("latLng", Map.of("latitude", originLat, "longitude", originLng)));
            } else {
                originObj.put("address", origin);
            }
            body.put("origin", originObj);

            // 2. Destination Waypoint
            Map<String, Object> destObj = new HashMap<>();
            if (destPlaceId != null && !destPlaceId.trim().isEmpty() && !destPlaceId.startsWith("fallback_")) {
                destObj.put("placeId", destPlaceId.trim());
            } else if (destLat != null && destLng != null) {
                destObj.put("location", Map.of("latLng", Map.of("latitude", destLat, "longitude", destLng)));
            } else {
                destObj.put("address", destination);
            }
            body.put("destination", destObj);

            // 3. Travel Mode & Routing Preference
            String mode = "DRIVE";
            if ("TWO_WHEELER".equalsIgnoreCase(travelModeStr) || "two-wheeler".equalsIgnoreCase(travelModeStr)) {
                mode = "TWO_WHEELER";
            } else if ("BICYCLE".equalsIgnoreCase(travelModeStr) || "cycling".equalsIgnoreCase(travelModeStr)) {
                mode = "BICYCLE";
            } else if ("WALK".equalsIgnoreCase(travelModeStr) || "walking".equalsIgnoreCase(travelModeStr)) {
                mode = "WALK";
            } else if ("TRANSIT".equalsIgnoreCase(travelModeStr) || "transit".equalsIgnoreCase(travelModeStr)) {
                mode = "TRANSIT";
            }

            body.put("travelMode", mode);
            // TRAFFIC_AWARE_OPTIMAL can suppress alternative routes. Use TRAFFIC_AWARE for alternatives.
            if ("DRIVE".equals(mode) || "TWO_WHEELER".equals(mode)) {
                body.put("routingPreference", "TRAFFIC_AWARE");
            }
            body.put("computeAlternativeRoutes", true);
            body.put("languageCode", "en-IN");
            body.put("regionCode", "IN");
            body.put("units", "METRIC");
            body.put("extraComputations", List.of("TOLLS"));
            // Do not add intermediates/waypoints — Google will not return alternatives if present.

            Map<String, Object> modifiers = new HashMap<>();
            if (avoidTolls) modifiers.put("avoidTolls", true);
            if (avoidHighways) modifiers.put("avoidHighways", true);
            if (avoidFerries) modifiers.put("avoidFerries", true);
            if (!modifiers.isEmpty()) {
                body.put("routeModifiers", modifiers);
            }

            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(url, requestEntity, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                List<Map<String, Object>> routes = (List<Map<String, Object>>) response.getBody().get("routes");
                int count = routes == null ? 0 : routes.size();
                System.out.println("[GoogleRoutesService] computeAlternativeRoutes=true routingPreference=TRAFFIC_AWARE travelMode="
                        + mode + " routes.length=" + count);
                if (routes != null && !routes.isEmpty()) {
                    return parseGoogleRoutesV2(routes, origin, destination);
                }
            }
        } catch (org.springframework.web.client.HttpStatusCodeException httpEx) {
            System.err.println("[GoogleRoutesService] HTTP " + httpEx.getStatusCode() + " " + httpEx.getResponseBodyAsString());
        } catch (Exception e) {
            System.err.println("[GoogleRoutesService] Error calling Google Routes API v2: " + e.getMessage());
        }

        return Collections.emptyList();
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> parseGoogleRoutesV2(List<Map<String, Object>> routes, String origin, String destination) {
        List<Map<String, Object>> parsedRoutes = new ArrayList<>();
        long routeIdCounter = 1000;
        Set<String> seenPolylines = new HashSet<>();
        int googleIndex = 0;

        for (Map<String, Object> r : routes) {
            Number distMeters = (Number) r.get("distanceMeters");
            double distanceKm = distMeters != null ? distMeters.doubleValue() / 1000.0 : 0.0;

            double trafficTimeMins = parseDurationMinutes(r.get("duration"));
            double normalTimeMins = parseDurationMinutes(r.get("staticDuration"));
            if (normalTimeMins <= 0) normalTimeMins = trafficTimeMins;

            String encodedPolyline = "";
            Map<String, Object> polylineObj = (Map<String, Object>) r.get("polyline");
            if (polylineObj != null && polylineObj.get("encodedPolyline") != null) {
                encodedPolyline = String.valueOf(polylineObj.get("encodedPolyline"));
            }
            if (encodedPolyline != null && !encodedPolyline.isEmpty()) {
                String polyKey = encodedPolyline.length() > 120 ? encodedPolyline.substring(0, 120) : encodedPolyline;
                if (seenPolylines.contains(polyKey)) {
                    continue;
                }
                seenPolylines.add(polyKey);
            }

            List<String> routeLabels = new ArrayList<>();
            Object labelsObj = r.get("routeLabels");
            if (labelsObj instanceof List) {
                for (Object label : (List<?>) labelsObj) {
                    if (label != null) routeLabels.add(String.valueOf(label));
                }
            }
            boolean googleDefault = googleIndex == 0 || routeLabels.contains("DEFAULT_ROUTE");

            List<String> majorRoads = extractMajorRoads(r);
            List<Map<String, Object>> navigationSteps = extractNavigationSteps(r);

            String description = (String) r.get("description");
            if (description == null || description.trim().isEmpty()) {
                description = !majorRoads.isEmpty() ? majorRoads.get(0) : "Google road corridor";
            }

            String tollInfo = "No Tolls";
            Map<String, Object> advisory = (Map<String, Object>) r.get("travelAdvisory");
            if (advisory != null && advisory.get("tollInfo") != null) {
                tollInfo = "Tolls on Route";
            }

            String routeName = "Via " + description;
            System.out.println("[GoogleRoutesService] Route " + (googleIndex + 1)
                    + " label=" + (routeLabels.isEmpty() ? description : String.join(",", routeLabels))
                    + " distanceKm=" + Math.round(distanceKm * 10.0) / 10.0
                    + " durationMin=" + Math.round(trafficTimeMins * 10.0) / 10.0
                    + " polylineChars=" + (encodedPolyline == null ? 0 : encodedPolyline.length()));

            Map<String, Object> routeData = new HashMap<>();
            routeData.put("routeId", routeIdCounter++);
            routeData.put("googleRouteIndex", googleIndex);
            routeData.put("isGoogleDefault", googleDefault);
            routeData.put("routeLabel", routeLabels.isEmpty() ? "Route " + (googleIndex + 1) : routeLabels.get(0));
            routeData.put("routeName", routeName);
            routeData.put("source", origin);
            routeData.put("destination", destination);
            routeData.put("distanceKm", Math.round(distanceKm * 10.0) / 10.0);
            routeData.put("normalTimeMins", Math.round(normalTimeMins * 10.0) / 10.0);
            routeData.put("estimatedTimeMins", Math.round(trafficTimeMins * 10.0) / 10.0);
            routeData.put("delayMins", Math.max(0.0, Math.round((trafficTimeMins - normalTimeMins) * 10.0) / 10.0));
            routeData.put("primaryRoad", description);
            routeData.put("encodedPolyline", encodedPolyline);
            routeData.put("tollInfo", tollInfo);
            routeData.put("majorRoads", majorRoads.isEmpty() ? List.of(description) : majorRoads);
            routeData.put("routeSummary", "Route via " + description);
            routeData.put("dataSourceType", "REAL_API");
            routeData.put("navigationSteps", navigationSteps);

            parsedRoutes.add(routeData);
            googleIndex++;
        }

        return parsedRoutes;
    }

    private double parseDurationMinutes(Object durationObj) {
        if (durationObj == null) return 0;
        if (durationObj instanceof Number) {
            return ((Number) durationObj).doubleValue() / 60.0;
        }
        String durationStr = String.valueOf(durationObj);
        if (durationStr.isEmpty() || "null".equals(durationStr)) return 0;
        try {
            String cleaned = durationStr.replace("s", "").trim();
            return Double.parseDouble(cleaned) / 60.0;
        } catch (Exception e) {
            return 0;
        }
    }

    @SuppressWarnings("unchecked")
    private List<String> extractMajorRoads(Map<String, Object> route) {
        LinkedHashSet<String> roads = new LinkedHashSet<>();
        List<Map<String, Object>> legs = (List<Map<String, Object>>) route.get("legs");
        if (legs == null) return new ArrayList<>();
        for (Map<String, Object> leg : legs) {
            List<Map<String, Object>> steps = (List<Map<String, Object>>) leg.get("steps");
            if (steps == null) continue;
            for (Map<String, Object> step : steps) {
                Map<String, Object> localized = (Map<String, Object>) step.get("localizedValues");
                if (localized != null && localized.get("instruction") instanceof Map) {
                    Object text = ((Map<String, Object>) localized.get("instruction")).get("text");
                    if (text != null) {
                        String road = extractRoadName(String.valueOf(text));
                        if (road != null) roads.add(road);
                    }
                }
                Map<String, Object> nav = (Map<String, Object>) step.get("navigationInstruction");
                if (nav != null && nav.get("instructions") != null) {
                    String road = extractRoadName(String.valueOf(nav.get("instructions")));
                    if (road != null) roads.add(road);
                }
            }
        }
        return new ArrayList<>(roads);
    }

    private String extractRoadName(String instruction) {
        if (instruction == null || instruction.isBlank()) return null;
        String plain = instruction.replaceAll("<[^>]*>", " ").trim();
        String[] markers = {" onto ", " on ", " toward ", " towards "};
        String lower = plain.toLowerCase();
        for (String marker : markers) {
            int idx = lower.indexOf(marker);
            if (idx >= 0) {
                String rest = plain.substring(idx + marker.length()).trim();
                rest = rest.replaceAll("(?i)\\s+(and then|then|for|at)\\b.*", "").trim();
                if (rest.length() > 2 && rest.length() < 60) return rest;
            }
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> extractNavigationSteps(Map<String, Object> route) {
        List<Map<String, Object>> navSteps = new ArrayList<>();
        List<Map<String, Object>> legs = (List<Map<String, Object>>) route.get("legs");
        if (legs == null) return navSteps;
        for (Map<String, Object> leg : legs) {
            List<Map<String, Object>> steps = (List<Map<String, Object>>) leg.get("steps");
            if (steps == null) continue;
            for (Map<String, Object> step : steps) {
                String instruction = "Continue";
                Map<String, Object> nav = (Map<String, Object>) step.get("navigationInstruction");
                String maneuver = "";
                if (nav != null) {
                    if (nav.get("instructions") != null) instruction = String.valueOf(nav.get("instructions"));
                    if (nav.get("maneuver") != null) maneuver = String.valueOf(nav.get("maneuver"));
                }
                Map<String, Object> localized = (Map<String, Object>) step.get("localizedValues");
                String distanceText = "";
                if (localized != null && localized.get("distance") instanceof Map) {
                    Object text = ((Map<String, Object>) localized.get("distance")).get("text");
                    if (text != null) distanceText = String.valueOf(text);
                }
                Map<String, Object> item = new HashMap<>();
                item.put("instruction", instruction.replaceAll("<[^>]*>", " ").trim());
                item.put("distanceText", distanceText.isEmpty() ? "Continue" : distanceText);
                String roadName = extractRoadName(instruction);
                item.put("roadName", roadName != null ? roadName : instruction.replaceAll("<[^>]*>", " ").trim());
                item.put("icon", maneuverIcon(maneuver));
                item.put("nextPreview", "Continue on route");
                navSteps.add(item);
            }
        }
        for (int i = 0; i < navSteps.size() - 1; i++) {
            navSteps.get(i).put("nextPreview", navSteps.get(i + 1).get("instruction"));
        }
        return navSteps;
    }

    private String maneuverIcon(String maneuver) {
        if (maneuver == null) return "fa-arrow-up";
        String m = maneuver.toLowerCase();
        if (m.contains("left")) return "fa-arrow-turn-left";
        if (m.contains("right")) return "fa-arrow-turn-right";
        if (m.contains("uturn") || m.contains("u_turn")) return "fa-arrow-rotate-left";
        if (m.contains("ramp") || m.contains("fork") || m.contains("merge")) return "fa-code-branch";
        if (m.contains("arrive") || m.contains("destination")) return "fa-flag-checkered";
        return "fa-arrow-up";
    }
}
