package com.sruniversity.smartroute.integration.googlemaps;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class GooglePlacesService {

    @Value("${google.maps.api.key:${GOOGLE_MAPS_API_KEY:}}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();

    public boolean isApiKeyAvailable() {
        return apiKey != null 
                && !apiKey.trim().isEmpty() 
                && !apiKey.contains("YOUR_API_KEY")
                && apiKey.trim().startsWith("AIza");
    }

    /**
     * Search places across India using Google Places API (Autocomplete / TextSearch).
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> searchPlaces(String query) {
        if (!isApiKeyAvailable() || query == null || query.trim().isEmpty()) {
            return getIndiaWideFallbackPlaces(query);
        }

        try {
            String encodedQuery = URLEncoder.encode(query.trim(), StandardCharsets.UTF_8);
            String url = "https://maps.googleapis.com/maps/api/place/autocomplete/json" +
                    "?input=" + encodedQuery +
                    "&components=country:in" + // India-wide location support
                    "&key=" + apiKey.trim();

            Map<String, Object> resp = restTemplate.getForObject(url, Map.class);
            if (resp != null && "OK".equals(resp.get("status"))) {
                List<Map<String, Object>> predictions = (List<Map<String, Object>>) resp.get("predictions");
                List<Map<String, Object>> results = new ArrayList<>();
                if (predictions != null) {
                    for (Map<String, Object> pred : predictions) {
                        Map<String, Object> item = new HashMap<>();
                        item.put("placeId", pred.get("place_id"));
                        item.put("description", pred.get("description"));

                        Map<String, Object> formatting = (Map<String, Object>) pred.get("structured_formatting");
                        if (formatting != null) {
                            item.put("mainText", formatting.get("main_text"));
                            item.put("secondaryText", formatting.get("secondary_text"));
                        } else {
                            item.put("mainText", pred.get("description"));
                        }
                        results.add(item);
                    }
                }
                return results;
            }
        } catch (Exception e) {
            System.err.println("[GooglePlacesService] Error searching places: " + e.getMessage());
        }

        return getIndiaWideFallbackPlaces(query);
    }

    private List<Map<String, Object>> getIndiaWideFallbackPlaces(String query) {
        if (query == null || query.trim().isEmpty()) return Collections.emptyList();
        String q = query.trim();
        String lower = q.toLowerCase();

        List<Map<String, String>> catalog = List.of(
                Map.of("mainText", "SR University", "secondaryText", "Ananthasagar, Hasanparthy, Hanamkonda, Telangana", "description", "SR University, Ananthasagar, Hasanparthy, Hanamkonda"),
                Map.of("mainText", "Warangal", "secondaryText", "Telangana, India", "description", "Warangal, Telangana, India"),
                Map.of("mainText", "Warangal Fort", "secondaryText", "Warangal, Telangana, India", "description", "Warangal Fort, Warangal, Telangana"),
                Map.of("mainText", "Warangal Railway Station", "secondaryText", "Station Road, Warangal, Telangana", "description", "Warangal Railway Station, Warangal"),
                Map.of("mainText", "Hanamkonda", "secondaryText", "Warangal Urban, Telangana, India", "description", "Hanamkonda, Telangana, India"),
                Map.of("mainText", "Hanamkonda Bus Station", "secondaryText", "Bus Stand Road, Hanamkonda, Telangana", "description", "Hanamkonda Bus Station, Hanamkonda"),
                Map.of("mainText", "Kazipet", "secondaryText", "Hanamkonda, Telangana, India", "description", "Kazipet, Telangana, India"),
                Map.of("mainText", "Kazipet Junction", "secondaryText", "Railway Station, Kazipet, Telangana", "description", "Kazipet Junction, Kazipet"),
                Map.of("mainText", "Kazipet Railway Stadium", "secondaryText", "Entry Rd, Diesel Colony, Kazipet, Telangana", "description", "Kazipet Railway Stadium, Kazipet"),
                Map.of("mainText", "NIT Warangal", "secondaryText", "National Institute of Technology, Hanamkonda, Telangana", "description", "NIT Warangal, Hanamkonda"),
                Map.of("mainText", "Bhadrakali Temple", "secondaryText", "Bhadrakali Lake Bund, Warangal, Telangana", "description", "Bhadrakali Temple, Warangal, Telangana"),
                Map.of("mainText", "Ramappa Temple", "secondaryText", "Palampet, Mulugu District, Telangana", "description", "Ramappa Temple, Palampet, Telangana"),
                Map.of("mainText", "Thousand Pillar Temple", "secondaryText", "Hanamkonda, Warangal, Telangana", "description", "Thousand Pillar Temple, Hanamkonda"),
                Map.of("mainText", "Kakatiya University", "secondaryText", "Vidyaranyapuri, Hanamkonda, Telangana", "description", "Kakatiya University, Hanamkonda"),
                Map.of("mainText", "Hyderabad", "secondaryText", "Telangana, India", "description", "Hyderabad, Telangana, India"),
                Map.of("mainText", "Rajiv Gandhi International Airport (RGIA)", "secondaryText", "Shamshabad, Hyderabad, Telangana", "description", "Rajiv Gandhi International Airport, Shamshabad, Hyderabad"),
                Map.of("mainText", "Secunderabad Railway Station", "secondaryText", "Secunderabad, Telangana", "description", "Secunderabad Railway Station, Secunderabad"),
                Map.of("mainText", "Karimnagar", "secondaryText", "Telangana, India", "description", "Karimnagar, Telangana, India"),
                Map.of("mainText", "Bengaluru", "secondaryText", "Karnataka, India", "description", "Bengaluru, Karnataka, India"),
                Map.of("mainText", "Vijayawada", "secondaryText", "Andhra Pradesh, India", "description", "Vijayawada, Andhra Pradesh, India"),
                Map.of("mainText", "Chennai", "secondaryText", "Tamil Nadu, India", "description", "Chennai, Tamil Nadu, India"),
                Map.of("mainText", "Mumbai", "secondaryText", "Maharashtra, India", "description", "Mumbai, Maharashtra, India"),
                Map.of("mainText", "Delhi", "secondaryText", "India", "description", "New Delhi, Delhi, India"),
                Map.of("mainText", "Kolkata", "secondaryText", "West Bengal, India", "description", "Kolkata, West Bengal, India"),
                Map.of("mainText", "Pune", "secondaryText", "Maharashtra, India", "description", "Pune, Maharashtra, India"),
                Map.of("mainText", "Ahmedabad", "secondaryText", "Gujarat, India", "description", "Ahmedabad, Gujarat, India"),
                Map.of("mainText", "Jaipur", "secondaryText", "Rajasthan, India", "description", "Jaipur, Rajasthan, India"),
                Map.of("mainText", "Kochi", "secondaryText", "Kerala, India", "description", "Kochi, Kerala, India"),
                Map.of("mainText", "Visakhapatnam", "secondaryText", "Andhra Pradesh, India", "description", "Visakhapatnam, Andhra Pradesh, India")
        );

        List<Map<String, Object>> matches = new ArrayList<>();
        for (Map<String, String> item : catalog) {
            if (item.get("mainText").toLowerCase().contains(lower) || item.get("description").toLowerCase().contains(lower) || item.get("secondaryText").toLowerCase().contains(lower)) {
                Map<String, Object> map = new HashMap<>(item);
                map.put("placeId", "fallback_" + UUID.nameUUIDFromBytes(item.get("mainText").getBytes()).toString());
                matches.add(map);
            }
        }

        // If not in static list, query OpenStreetMap Nominatim for any location in India
        if (matches.size() < 3 && q.length() >= 2) {
            try {
                String enc = URLEncoder.encode(q, StandardCharsets.UTF_8);
                String nominatimUrl = "https://nominatim.openstreetmap.org/search?q=" + enc + "&format=json&countrycodes=in&limit=5";
                
                HttpHeaders headers = new HttpHeaders();
                headers.set("User-Agent", "SRUTrafficManagementSystem/2.0");
                HttpEntity<Void> entity = new HttpEntity<>(headers);
                
                ResponseEntity<List> resp = restTemplate.exchange(nominatimUrl, HttpMethod.GET, entity, List.class);
                if (resp.getStatusCode().is2xxSuccessful() && resp.getBody() != null) {
                    for (Object obj : resp.getBody()) {
                        if (obj instanceof Map) {
                            Map<String, Object> osm = (Map<String, Object>) obj;
                            String name = (String) osm.get("name");
                            String disp = (String) osm.get("display_name");
                            if (name == null || name.isEmpty()) name = disp.split(",")[0];

                            Map<String, Object> item = new HashMap<>();
                            item.put("placeId", "osm_" + osm.get("place_id"));
                            item.put("mainText", name);
                            item.put("secondaryText", disp);
                            item.put("description", disp);
                            if (osm.containsKey("lat") && osm.containsKey("lon")) {
                                item.put("lat", Double.parseDouble(osm.get("lat").toString()));
                                item.put("lng", Double.parseDouble(osm.get("lon").toString()));
                            }
                            matches.add(item);
                        }
                    }
                }
            } catch (Exception ex) {
                // Silently continue with matches gathered so far
            }
        }

        return matches;
    }
}
