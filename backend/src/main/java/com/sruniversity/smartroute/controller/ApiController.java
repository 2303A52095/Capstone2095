package com.sruniversity.smartroute.controller;

import com.sruniversity.smartroute.dto.*;
import com.sruniversity.smartroute.entity.*;
import com.sruniversity.smartroute.integration.googlemaps.GooglePlacesService;
import com.sruniversity.smartroute.repository.RecentSearchRepository;
import com.sruniversity.smartroute.repository.RouteHistoryRepository;
import com.sruniversity.smartroute.repository.SavedPlaceRepository;
import com.sruniversity.smartroute.service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ApiController {

    @Autowired
    private UserService userService;

    @Autowired
    private RouteRecommendationService routeRecommendationService;

    @Autowired
    private RecommendationService recommendationService;

    @Autowired
    private TrafficService trafficService;

    @Autowired
    private PredictionService predictionService;

    @Autowired
    private GooglePlacesService googlePlacesService;

    @Autowired
    private RouteHistoryRepository routeHistoryRepository;

    @Autowired
    private RecentSearchRepository recentSearchRepository;

    @Autowired
    private SavedPlaceRepository savedPlaceRepository;

    @Value("${google.maps.api.key:${GOOGLE_MAPS_API_KEY:}}")
    private String googleMapsApiKey;

    // 0. GET /api/config/maps - Returns Google Maps API Key safely to frontend
    @GetMapping("/config/maps")
    public ResponseEntity<Map<String, Object>> getMapsConfig() {
        Map<String, Object> config = new HashMap<>();
        boolean available = googleMapsApiKey != null 
                && !googleMapsApiKey.trim().isEmpty() 
                && !googleMapsApiKey.contains("YOUR_API_KEY")
                && googleMapsApiKey.trim().startsWith("AIza");
        config.put("apiKey", available ? googleMapsApiKey.trim() : "");
        config.put("apiKeyConfigured", available);
        config.put("defaultOrigin", RouteRecommendationService.DEFAULT_SOURCE);
        config.put("defaultOriginLat", RouteRecommendationService.SRU_LAT);
        config.put("defaultOriginLng", RouteRecommendationService.SRU_LNG);
        return ResponseEntity.ok(config);
    }

    // 1. GET /api/user/profile
    @GetMapping("/user/profile")
    public ResponseEntity<User> getUserProfile() {
        return ResponseEntity.ok(userService.getSraapMockUserProfile());
    }

    // 2. GET /api/routes - Compute default SRU corridor routes
    @GetMapping("/routes")
    public ResponseEntity<List<RouteRecommendationDTO>> getAllRoutes() {
        RouteRecommendationRequest req = new RouteRecommendationRequest();
        return ResponseEntity.ok(routeRecommendationService.calculateAndRecommendRoutes(req));
    }

    // 3. POST /api/routes/calculate (and legacy /api/routes/search)
    @PostMapping({"/routes/calculate", "/routes/search"})
    public ResponseEntity<List<RouteRecommendationDTO>> calculateRoutes(@RequestBody RouteRecommendationRequest req) {
        if (req == null) req = new RouteRecommendationRequest();
        List<RouteRecommendationDTO> recommendations = routeRecommendationService.calculateAndRecommendRoutes(req);

        // Record search in recent_searches
        if (req.getDestination() != null && !req.getDestination().trim().isEmpty()) {
            try {
                User user = userService.getSraapMockUserProfile();
                RecentSearch rs = RecentSearch.builder()
                        .user(user)
                        .placeName(req.getDestination().trim())
                        .latitude(req.getDestinationLat())
                        .longitude(req.getDestinationLng())
                        .searchedAt(LocalDateTime.now())
                        .build();
                recentSearchRepository.save(rs);
            } catch (Exception e) {
                System.err.println("[ApiController] Could not log recent search: " + e.getMessage());
            }
        }

        // Save top recommendation in route_history
        if (!recommendations.isEmpty()) {
            try {
                User user = userService.getSraapMockUserProfile();
                RouteRecommendationDTO top = recommendations.get(0);
                RouteHistory history = RouteHistory.builder()
                        .user(user)
                        .source(top.getSource())
                        .destination(top.getDestination())
                        .distance(top.getDistanceKm())
                        .duration(top.getNormalTimeMins())
                        .trafficDuration(top.getEstimatedTimeMins())
                        .recommended(true)
                        .build();
                routeHistoryRepository.save(history);
            } catch (Exception e) {
                System.err.println("[ApiController] Could not log route history: " + e.getMessage());
            }
        }

        return ResponseEntity.ok(recommendations);
    }

    // 4. POST /api/routes/recommend
    @PostMapping("/routes/recommend")
    public ResponseEntity<List<RouteRecommendationDTO>> getRouteRecommendations(@RequestBody(required = false) RouteRecommendationRequest req) {
        return calculateRoutes(req);
    }

    // 5. POST /api/search/place - Google Places API India-wide Autocomplete
    @PostMapping("/search/place")
    public ResponseEntity<List<Map<String, Object>>> searchPlace(@RequestBody Map<String, String> body) {
        String query = body != null ? body.get("query") : "";
        List<Map<String, Object>> places = googlePlacesService.searchPlaces(query);
        return ResponseEntity.ok(places);
    }

    // 6. GET /api/places/recent - Fetch user's recent searches & frequent destinations
    @GetMapping("/places/recent")
    public ResponseEntity<Map<String, Object>> getRecentPlaces() {
        User user = userService.getSraapMockUserProfile();
        List<RecentSearch> recents = recentSearchRepository.findTop10ByUserOrderBySearchedAtDesc(user);
        List<Object[]> frequentRows = recentSearchRepository.findFrequentDestinationsByUser(user);

        List<Map<String, Object>> frequentList = new ArrayList<>();
        for (Object[] row : frequentRows) {
            Map<String, Object> f = new HashMap<>();
            f.put("placeName", row[0]);
            f.put("count", row[1]);
            frequentList.add(f);
            if (frequentList.size() >= 5) break;
        }

        Map<String, Object> resp = new HashMap<>();
        resp.put("recentSearches", recents);
        resp.put("frequentDestinations", frequentList);
        return ResponseEntity.ok(resp);
    }

    // 7. DELETE /api/places/recent - Clear search history
    @DeleteMapping("/places/recent")
    public ResponseEntity<Map<String, String>> clearRecentPlaces() {
        User user = userService.getSraapMockUserProfile();
        recentSearchRepository.deleteByUser(user);
        return ResponseEntity.ok(Map.of("status", "SUCCESS", "message", "Recent search history cleared"));
    }

    // 8. GET /api/places/saved - Get user's saved places
    @GetMapping("/places/saved")
    public ResponseEntity<List<SavedPlace>> getSavedPlaces() {
        User user = userService.getSraapMockUserProfile();
        return ResponseEntity.ok(savedPlaceRepository.findByUser(user));
    }

    // 9. POST /api/places/saved - Save place (Home, Hostel, Department, Office)
    @PostMapping("/places/saved")
    public ResponseEntity<SavedPlace> savePlace(@RequestBody SavedPlace place) {
        User user = userService.getSraapMockUserProfile();
        place.setUser(user);
        return ResponseEntity.ok(savedPlaceRepository.save(place));
    }

    // 10. DELETE /api/places/saved/{id} - Remove saved place
    @DeleteMapping("/places/saved/{id}")
    public ResponseEntity<Map<String, String>> deleteSavedPlace(@PathVariable Long id) {
        User user = userService.getSraapMockUserProfile();
        savedPlaceRepository.deleteByUserAndId(user, id);
        return ResponseEntity.ok(Map.of("status", "DELETED"));
    }

    // 11. GET /api/routes/history
    @GetMapping("/routes/history")
    public ResponseEntity<List<RouteHistory>> getRouteHistory() {
        return ResponseEntity.ok(routeHistoryRepository.findTop20ByOrderByCreatedAtDesc());
    }

    // 12. POST /api/routes/save - Explicitly save a route
    @PostMapping("/routes/save")
    public ResponseEntity<RouteHistory> saveRoute(@RequestBody RouteRecommendationDTO top) {
        User user = userService.getSraapMockUserProfile();
        RouteHistory history = RouteHistory.builder()
                .user(user)
                .source(top.getSource())
                .destination(top.getDestination())
                .distance(top.getDistanceKm())
                .duration(top.getNormalTimeMins())
                .trafficDuration(top.getEstimatedTimeMins())
                .recommended(Boolean.TRUE.equals(top.getIsRecommended()))
                .build();
        return ResponseEntity.ok(routeHistoryRepository.save(history));
    }

    // 13. GET /api/traffic/status (and legacy /api/traffic/current)
    @GetMapping({"/traffic/status", "/traffic/current"})
    public ResponseEntity<Map<String, Object>> getTrafficStatus() {
        List<TrafficHistory> currentTraffic = trafficService.getRecentTrafficFeeds();
        Map<String, Object> resp = new HashMap<>();
        resp.put("liveTrafficFeeds", currentTraffic);
        resp.put("systemStatus", "OPERATIONAL");
        resp.put("dataMode", googleMapsApiKey != null && !googleMapsApiKey.contains("YOUR_API_KEY") ? "GOOGLE_MAPS_LIVE" : "SRU_INTELLIGENT_BASELINE");
        resp.put("timestamp", new Date());
        return ResponseEntity.ok(resp);
    }

    // 14. GET /api/traffic/history
    @GetMapping("/traffic/history")
    public ResponseEntity<List<TrafficHistory>> getTrafficHistory() {
        return ResponseEntity.ok(trafficService.getAllTrafficHistory());
    }

    // 15. POST /api/ml/predict
    @PostMapping("/ml/predict")
    public ResponseEntity<MLPredictResponse> predictML(@RequestBody MLPredictRequest req) {
        return ResponseEntity.ok(predictionService.predictTraffic(req, "DIRECT_API_PREDICT"));
    }

    // 16. GET /api/user/preferences
    @GetMapping("/user/preferences")
    public ResponseEntity<UserPreferencesDTO> getUserPreferences(@RequestParam(required = false, defaultValue = "SRU-FAC-101") String employeeId) {
        return ResponseEntity.ok(userService.getUserPreferences(employeeId));
    }

    // 17. PUT /api/user/preferences
    @PutMapping("/user/preferences")
    public ResponseEntity<UserPreferencesDTO> updateUserPreferences(@RequestBody UserPreferencesDTO dto) {
        return ResponseEntity.ok(userService.updateUserPreferences(dto));
    }

    // 18. GET /api/dashboard
    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboard() {
        User user = userService.getSraapMockUserProfile();
        List<TrafficHistory> currentTraffic = trafficService.getRecentTrafficFeeds();

        Map<String, Object> map = new HashMap<>();
        map.put("systemTitle", "SMART ROUTE • SR UNIVERSITY");
        map.put("subtitle", "AI-Powered Traffic & Route Recommendation Platform");
        map.put("campusLocation", "SR University, Ananthasagar, Hasanparthy, Hanamkonda (18.0903° N, 79.4691° E)");
        map.put("stakeholderProfile", user);
        map.put("monitoredRoads", currentTraffic.size());
        map.put("totalActiveRoutes", 7);
        map.put("recentTrafficFeeds", currentTraffic);
        map.put("aiEngineStatus", "ONLINE (Google Maps Platform + ML Prediction Engine)");
        map.put("timestamp", new Date());

        return ResponseEntity.ok(map);
    }
}
