package com.sruniversity.smartroute.integration.googlemaps;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class GoogleMapsService {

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
        return isApiKeyAvailable() ? apiKey : "";
    }

    /**
     * Calls Google Maps Directions API for real-time traffic-aware routes if key is configured.
     * Otherwise returns empty list to trigger graceful fallback to demo/GIS engine.
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> fetchGoogleDirections(String origin, String destination, boolean avoidTolls, boolean avoidHighways) {
        if (!isApiKeyAvailable()) {
            return Collections.emptyList();
        }

        try {
            String encodedOrigin = URLEncoder.encode(origin, StandardCharsets.UTF_8);
            String encodedDest = URLEncoder.encode(destination, StandardCharsets.UTF_8);

            StringBuilder urlBuilder = new StringBuilder("https://maps.googleapis.com/maps/api/directions/json");
            urlBuilder.append("?origin=").append(encodedOrigin);
            urlBuilder.append("&destination=").append(encodedDest);
            urlBuilder.append("&departure_time=now");
            urlBuilder.append("&traffic_model=best_guess");
            urlBuilder.append("&alternatives=true");
            urlBuilder.append("&key=").append(apiKey);

            if (avoidTolls) urlBuilder.append("&avoid=tolls");
            if (avoidHighways) urlBuilder.append("&avoid=highways");

            Map<String, Object> response = restTemplate.getForObject(urlBuilder.toString(), Map.class);
            if (response != null && "OK".equals(response.get("status"))) {
                List<Map<String, Object>> routes = (List<Map<String, Object>>) response.get("routes");
                return parseGoogleRoutes(routes, origin, destination);
            }
        } catch (Exception e) {
            System.err.println("[GoogleMapsService] Error fetching live Google Directions API: " + e.getMessage());
        }

        return Collections.emptyList();
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> parseGoogleRoutes(List<Map<String, Object>> routes, String origin, String destination) {
        List<Map<String, Object>> parsedRoutes = new ArrayList<>();
        long routeIdCounter = 100;

        for (Map<String, Object> r : routes) {
            List<Map<String, Object>> legs = (List<Map<String, Object>>) r.get("legs");
            if (legs == null || legs.isEmpty()) continue;

            Map<String, Object> leg = legs.get(0);
            Map<String, Object> distanceObj = (Map<String, Object>) leg.get("distance");
            Map<String, Object> durationObj = (Map<String, Object>) leg.get("duration");
            Map<String, Object> durationInTrafficObj = (Map<String, Object>) leg.get("duration_in_traffic");

            double distanceKm = distanceObj != null ? ((Number) distanceObj.get("value")).doubleValue() / 1000.0 : 15.0;
            double normalTimeMins = durationObj != null ? ((Number) durationObj.get("value")).doubleValue() / 60.0 : 20.0;
            double trafficTimeMins = durationInTrafficObj != null ? ((Number) durationInTrafficObj.get("value")).doubleValue() / 60.0 : normalTimeMins;

            String summary = (String) r.get("summary");
            if (summary == null || summary.isEmpty()) summary = "Via Google Maps Primary Route";

            Map<String, Object> routeData = new HashMap<>();
            routeData.put("routeId", routeIdCounter++);
            routeData.put("routeName", summary);
            routeData.put("source", leg.get("start_address") != null ? leg.get("start_address") : origin);
            routeData.put("destination", leg.get("end_address") != null ? leg.get("end_address") : destination);
            routeData.put("distanceKm", Math.round(distanceKm * 10.0) / 10.0);
            routeData.put("normalTimeMins", Math.round(normalTimeMins * 10.0) / 10.0);
            routeData.put("estimatedTimeMins", Math.round(trafficTimeMins * 10.0) / 10.0);
            routeData.put("delayMins", Math.max(0.0, Math.round((trafficTimeMins - normalTimeMins) * 10.0) / 10.0));
            routeData.put("primaryRoad", summary);
            routeData.put("dataSourceType", "REAL_API");

            parsedRoutes.add(routeData);
        }

        return parsedRoutes;
    }

    public String generateGoogleNavigationUrl(String origin, String destination) {
        try {
            return "https://www.google.com/maps/dir/?api=1&origin=" +
                    URLEncoder.encode(origin, StandardCharsets.UTF_8) +
                    "&destination=" +
                    URLEncoder.encode(destination, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "https://www.google.com/maps";
        }
    }
}
