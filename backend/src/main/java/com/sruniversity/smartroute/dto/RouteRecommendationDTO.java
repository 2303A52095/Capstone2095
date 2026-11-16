package com.sruniversity.smartroute.dto;

import java.util.List;
import java.util.Map;

public class RouteRecommendationDTO {
    private Long routeId;
    private String routeName;
    private String source;
    private String destination;
    private Double distanceKm;
    private Double normalTimeMins;
    private Double estimatedTimeMins;
    private Double delayMins;
    private String trafficLevel;
    private Double congestionPercent;
    private Integer routeScore;
    private Boolean isRecommended;
    private String recommendationReason;
    private String primaryRoad;
    private String waypointsJson;
    private String encodedPolyline;
    private String navigationUrl;
    private String safetyStatus;
    private String dataSourceType;
    private String tollInfo;
    private String routeSummary;
    private List<String> majorRoads;
    private String eta;
    private Double mlPredictedTravelTime;
    private String mlCongestionCategory;
    private Boolean isGoogleDefault;
    private Integer googleRouteIndex;
    private String routeLabel;
    private List<Map<String, Object>> navigationSteps;

    public RouteRecommendationDTO() {}

    public RouteRecommendationDTO(Long routeId, String routeName, String source, String destination, Double distanceKm, Double normalTimeMins, Double estimatedTimeMins, Double delayMins, String trafficLevel, Double congestionPercent, Integer routeScore, Boolean isRecommended, String recommendationReason, String primaryRoad, String waypointsJson, String encodedPolyline, String navigationUrl, String safetyStatus, String dataSourceType, String tollInfo, String routeSummary, List<String> majorRoads, String eta, Double mlPredictedTravelTime, String mlCongestionCategory) {
        this.routeId = routeId;
        this.routeName = routeName;
        this.source = source;
        this.destination = destination;
        this.distanceKm = distanceKm;
        this.normalTimeMins = normalTimeMins;
        this.estimatedTimeMins = estimatedTimeMins;
        this.delayMins = delayMins;
        this.trafficLevel = trafficLevel;
        this.congestionPercent = congestionPercent;
        this.routeScore = routeScore;
        this.isRecommended = isRecommended;
        this.recommendationReason = recommendationReason;
        this.primaryRoad = primaryRoad;
        this.waypointsJson = waypointsJson;
        this.encodedPolyline = encodedPolyline;
        this.navigationUrl = navigationUrl;
        this.safetyStatus = safetyStatus;
        this.dataSourceType = dataSourceType;
        this.tollInfo = tollInfo;
        this.routeSummary = routeSummary;
        this.majorRoads = majorRoads;
        this.eta = eta;
        this.mlPredictedTravelTime = mlPredictedTravelTime;
        this.mlCongestionCategory = mlCongestionCategory;
    }

    public static RouteRecommendationDTOBuilder builder() {
        return new RouteRecommendationDTOBuilder();
    }

    public static class RouteRecommendationDTOBuilder {
        private Long routeId;
        private String routeName;
        private String source;
        private String destination;
        private Double distanceKm;
        private Double normalTimeMins;
        private Double estimatedTimeMins;
        private Double delayMins;
        private String trafficLevel;
        private Double congestionPercent;
        private Integer routeScore;
        private Boolean isRecommended;
        private String recommendationReason;
        private String primaryRoad;
        private String waypointsJson;
        private String encodedPolyline;
        private String navigationUrl;
        private String safetyStatus;
        private String dataSourceType;
        private String tollInfo;
        private String routeSummary;
        private List<String> majorRoads;
        private String eta;
        private Double mlPredictedTravelTime;
        private String mlCongestionCategory;

        public RouteRecommendationDTOBuilder routeId(Long routeId) { this.routeId = routeId; return this; }
        public RouteRecommendationDTOBuilder routeName(String routeName) { this.routeName = routeName; return this; }
        public RouteRecommendationDTOBuilder source(String source) { this.source = source; return this; }
        public RouteRecommendationDTOBuilder destination(String destination) { this.destination = destination; return this; }
        public RouteRecommendationDTOBuilder distanceKm(Double distanceKm) { this.distanceKm = distanceKm; return this; }
        public RouteRecommendationDTOBuilder normalTimeMins(Double normalTimeMins) { this.normalTimeMins = normalTimeMins; return this; }
        public RouteRecommendationDTOBuilder estimatedTimeMins(Double estimatedTimeMins) { this.estimatedTimeMins = estimatedTimeMins; return this; }
        public RouteRecommendationDTOBuilder delayMins(Double delayMins) { this.delayMins = delayMins; return this; }
        public RouteRecommendationDTOBuilder trafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; return this; }
        public RouteRecommendationDTOBuilder congestionPercent(Double congestionPercent) { this.congestionPercent = congestionPercent; return this; }
        public RouteRecommendationDTOBuilder routeScore(Integer routeScore) { this.routeScore = routeScore; return this; }
        public RouteRecommendationDTOBuilder isRecommended(Boolean isRecommended) { this.isRecommended = isRecommended; return this; }
        public RouteRecommendationDTOBuilder recommendationReason(String recommendationReason) { this.recommendationReason = recommendationReason; return this; }
        public RouteRecommendationDTOBuilder primaryRoad(String primaryRoad) { this.primaryRoad = primaryRoad; return this; }
        public RouteRecommendationDTOBuilder waypointsJson(String waypointsJson) { this.waypointsJson = waypointsJson; return this; }
        public RouteRecommendationDTOBuilder encodedPolyline(String encodedPolyline) { this.encodedPolyline = encodedPolyline; return this; }
        public RouteRecommendationDTOBuilder navigationUrl(String navigationUrl) { this.navigationUrl = navigationUrl; return this; }
        public RouteRecommendationDTOBuilder safetyStatus(String safetyStatus) { this.safetyStatus = safetyStatus; return this; }
        public RouteRecommendationDTOBuilder dataSourceType(String dataSourceType) { this.dataSourceType = dataSourceType; return this; }
        public RouteRecommendationDTOBuilder tollInfo(String tollInfo) { this.tollInfo = tollInfo; return this; }
        public RouteRecommendationDTOBuilder routeSummary(String routeSummary) { this.routeSummary = routeSummary; return this; }
        public RouteRecommendationDTOBuilder majorRoads(List<String> majorRoads) { this.majorRoads = majorRoads; return this; }
        public RouteRecommendationDTOBuilder eta(String eta) { this.eta = eta; return this; }
        public RouteRecommendationDTOBuilder mlPredictedTravelTime(Double mlPredictedTravelTime) { this.mlPredictedTravelTime = mlPredictedTravelTime; return this; }
        public RouteRecommendationDTOBuilder mlCongestionCategory(String mlCongestionCategory) { this.mlCongestionCategory = mlCongestionCategory; return this; }
        public RouteRecommendationDTO build() {
            return new RouteRecommendationDTO(routeId, routeName, source, destination, distanceKm, normalTimeMins, estimatedTimeMins, delayMins, trafficLevel, congestionPercent, routeScore, isRecommended, recommendationReason, primaryRoad, waypointsJson, encodedPolyline, navigationUrl, safetyStatus, dataSourceType, tollInfo, routeSummary, majorRoads, eta, mlPredictedTravelTime, mlCongestionCategory);
        }
    }

    public Long getRouteId() { return routeId; }
    public void setRouteId(Long routeId) { this.routeId = routeId; }
    public String getRouteName() { return routeName; }
    public void setRouteName(String routeName) { this.routeName = routeName; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }
    public Double getNormalTimeMins() { return normalTimeMins; }
    public void setNormalTimeMins(Double normalTimeMins) { this.normalTimeMins = normalTimeMins; }
    public Double getEstimatedTimeMins() { return estimatedTimeMins; }
    public void setEstimatedTimeMins(Double estimatedTimeMins) { this.estimatedTimeMins = estimatedTimeMins; }
    public Double getDelayMins() { return delayMins; }
    public void setDelayMins(Double delayMins) { this.delayMins = delayMins; }
    public String getTrafficLevel() { return trafficLevel; }
    public void setTrafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; }
    public Double getCongestionPercent() { return congestionPercent; }
    public void setCongestionPercent(Double congestionPercent) { this.congestionPercent = congestionPercent; }
    public Integer getRouteScore() { return routeScore; }
    public void setRouteScore(Integer routeScore) { this.routeScore = routeScore; }
    public Boolean getIsRecommended() { return isRecommended; }
    public void setIsRecommended(Boolean isRecommended) { this.isRecommended = isRecommended; }
    public String getRecommendationReason() { return recommendationReason; }
    public void setRecommendationReason(String recommendationReason) { this.recommendationReason = recommendationReason; }
    public String getPrimaryRoad() { return primaryRoad; }
    public void setPrimaryRoad(String primaryRoad) { this.primaryRoad = primaryRoad; }
    public String getWaypointsJson() { return waypointsJson; }
    public void setWaypointsJson(String waypointsJson) { this.waypointsJson = waypointsJson; }
    public String getEncodedPolyline() { return encodedPolyline; }
    public void setEncodedPolyline(String encodedPolyline) { this.encodedPolyline = encodedPolyline; }
    public String getNavigationUrl() { return navigationUrl; }
    public void setNavigationUrl(String navigationUrl) { this.navigationUrl = navigationUrl; }
    public String getSafetyStatus() { return safetyStatus; }
    public void setSafetyStatus(String safetyStatus) { this.safetyStatus = safetyStatus; }
    public String getDataSourceType() { return dataSourceType; }
    public void setDataSourceType(String dataSourceType) { this.dataSourceType = dataSourceType; }
    public String getTollInfo() { return tollInfo; }
    public void setTollInfo(String tollInfo) { this.tollInfo = tollInfo; }
    public String getRouteSummary() { return routeSummary; }
    public void setRouteSummary(String routeSummary) { this.routeSummary = routeSummary; }
    public List<String> getMajorRoads() { return majorRoads; }
    public void setMajorRoads(List<String> majorRoads) { this.majorRoads = majorRoads; }
    public String getEta() { return eta; }
    public void setEta(String eta) { this.eta = eta; }
    public Double getMlPredictedTravelTime() { return mlPredictedTravelTime; }
    public void setMlPredictedTravelTime(Double mlPredictedTravelTime) { this.mlPredictedTravelTime = mlPredictedTravelTime; }
    public String getMlCongestionCategory() { return mlCongestionCategory; }
    public void setMlCongestionCategory(String mlCongestionCategory) { this.mlCongestionCategory = mlCongestionCategory; }
    public Boolean getIsGoogleDefault() { return isGoogleDefault; }
    public void setIsGoogleDefault(Boolean isGoogleDefault) { this.isGoogleDefault = isGoogleDefault; }
    public Integer getGoogleRouteIndex() { return googleRouteIndex; }
    public void setGoogleRouteIndex(Integer googleRouteIndex) { this.googleRouteIndex = googleRouteIndex; }
    public String getRouteLabel() { return routeLabel; }
    public void setRouteLabel(String routeLabel) { this.routeLabel = routeLabel; }
    public List<Map<String, Object>> getNavigationSteps() { return navigationSteps; }
    public void setNavigationSteps(List<Map<String, Object>> navigationSteps) { this.navigationSteps = navigationSteps; }
}
