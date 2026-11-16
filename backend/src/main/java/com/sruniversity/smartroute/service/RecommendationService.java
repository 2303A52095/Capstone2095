package com.sruniversity.smartroute.service;

import com.sruniversity.smartroute.dto.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Backward compatibility wrapper delegating to modern RouteRecommendationService.
 */
@Service
public class RecommendationService {

    @Autowired
    private RouteRecommendationService routeRecommendationService;

    public List<RouteRecommendationDTO> getRecommendations(RouteRecommendationRequest req) {
        return routeRecommendationService.calculateAndRecommendRoutes(req);
    }
}
