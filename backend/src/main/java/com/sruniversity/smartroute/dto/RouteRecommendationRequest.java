package com.sruniversity.smartroute.dto;

public class RouteRecommendationRequest {
    private String origin;
    private Double originLat;
    private Double originLng;
    private String destination;
    private Double destinationLat;
    private Double destinationLng;
    private Integer hourOfDay;
    private Integer weatherCode;
    private Boolean avoidTolls;
    private Boolean avoidHighways;
    private Boolean avoidFerries;
    private String routePreference; // "FASTEST", "SHORTEST", "BALANCED"
    private String travelMode; // "DRIVE", "TWO_WHEELER", "TRANSIT", "WALK", "BICYCLE"

    private String originPlaceId;
    private String destinationPlaceId;
    private java.util.List<String> waypoints; // Intermediate stops / via points

    public RouteRecommendationRequest() {}

    public RouteRecommendationRequest(String origin, Double originLat, Double originLng, String destination, Double destinationLat, Double destinationLng, Integer hourOfDay, Integer weatherCode, Boolean avoidTolls, Boolean avoidHighways, String travelMode) {
        this.origin = origin;
        this.originLat = originLat;
        this.originLng = originLng;
        this.destination = destination;
        this.destinationLat = destinationLat;
        this.destinationLng = destinationLng;
        this.hourOfDay = hourOfDay;
        this.weatherCode = weatherCode;
        this.avoidTolls = avoidTolls;
        this.avoidHighways = avoidHighways;
        this.travelMode = travelMode;
    }

    public static RouteRecommendationRequestBuilder builder() {
        return new RouteRecommendationRequestBuilder();
    }

    public static class RouteRecommendationRequestBuilder {
        private String origin;
        private Double originLat;
        private Double originLng;
        private String destination;
        private Double destinationLat;
        private Double destinationLng;
        private Integer hourOfDay;
        private Integer weatherCode;
        private Boolean avoidTolls;
        private Boolean avoidHighways;
        private String travelMode;
        private String originPlaceId;
        private String destinationPlaceId;

        private Boolean avoidFerries;
        private String routePreference;

        public RouteRecommendationRequestBuilder origin(String origin) { this.origin = origin; return this; }
        public RouteRecommendationRequestBuilder originLat(Double originLat) { this.originLat = originLat; return this; }
        public RouteRecommendationRequestBuilder originLng(Double originLng) { this.originLng = originLng; return this; }
        public RouteRecommendationRequestBuilder destination(String destination) { this.destination = destination; return this; }
        public RouteRecommendationRequestBuilder destinationLat(Double destinationLat) { this.destinationLat = destinationLat; return this; }
        public RouteRecommendationRequestBuilder destinationLng(Double destinationLng) { this.destinationLng = destinationLng; return this; }
        public RouteRecommendationRequestBuilder hourOfDay(Integer hourOfDay) { this.hourOfDay = hourOfDay; return this; }
        public RouteRecommendationRequestBuilder weatherCode(Integer weatherCode) { this.weatherCode = weatherCode; return this; }
        public RouteRecommendationRequestBuilder avoidTolls(Boolean avoidTolls) { this.avoidTolls = avoidTolls; return this; }
        public RouteRecommendationRequestBuilder avoidHighways(Boolean avoidHighways) { this.avoidHighways = avoidHighways; return this; }
        public RouteRecommendationRequestBuilder avoidFerries(Boolean avoidFerries) { this.avoidFerries = avoidFerries; return this; }
        public RouteRecommendationRequestBuilder routePreference(String routePreference) { this.routePreference = routePreference; return this; }
        public RouteRecommendationRequestBuilder travelMode(String travelMode) { this.travelMode = travelMode; return this; }
        public RouteRecommendationRequestBuilder originPlaceId(String originPlaceId) { this.originPlaceId = originPlaceId; return this; }
        public RouteRecommendationRequestBuilder destinationPlaceId(String destinationPlaceId) { this.destinationPlaceId = destinationPlaceId; return this; }
        public RouteRecommendationRequest build() {
            RouteRecommendationRequest req = new RouteRecommendationRequest(origin, originLat, originLng, destination, destinationLat, destinationLng, hourOfDay, weatherCode, avoidTolls, avoidHighways, travelMode);
            req.setAvoidFerries(avoidFerries);
            req.setRoutePreference(routePreference);
            req.setOriginPlaceId(originPlaceId);
            req.setDestinationPlaceId(destinationPlaceId);
            return req;
        }
    }

    public String getOrigin() { return origin; }
    public void setOrigin(String origin) { this.origin = origin; }
    public Double getOriginLat() { return originLat; }
    public void setOriginLat(Double originLat) { this.originLat = originLat; }
    public Double getOriginLng() { return originLng; }
    public void setOriginLng(Double originLng) { this.originLng = originLng; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public Double getDestinationLat() { return destinationLat; }
    public void setDestinationLat(Double destinationLat) { this.destinationLat = destinationLat; }
    public Double getDestinationLng() { return destinationLng; }
    public void setDestinationLng(Double destinationLng) { this.destinationLng = destinationLng; }
    public Integer getHourOfDay() { return hourOfDay; }
    public void setHourOfDay(Integer hourOfDay) { this.hourOfDay = hourOfDay; }
    public Integer getWeatherCode() { return weatherCode; }
    public void setWeatherCode(Integer weatherCode) { this.weatherCode = weatherCode; }
    public Boolean getAvoidTolls() { return avoidTolls; }
    public void setAvoidTolls(Boolean avoidTolls) { this.avoidTolls = avoidTolls; }
    public Boolean getAvoidHighways() { return avoidHighways; }
    public void setAvoidHighways(Boolean avoidHighways) { this.avoidHighways = avoidHighways; }
    public Boolean getAvoidFerries() { return avoidFerries; }
    public void setAvoidFerries(Boolean avoidFerries) { this.avoidFerries = avoidFerries; }
    public String getRoutePreference() { return routePreference; }
    public void setRoutePreference(String routePreference) { this.routePreference = routePreference; }
    public String getTravelMode() { return travelMode; }
    public void setTravelMode(String travelMode) { this.travelMode = travelMode; }
    public java.util.List<String> getWaypoints() { return waypoints; }
    public void setWaypoints(java.util.List<String> waypoints) { this.waypoints = waypoints; }
    public String getOriginPlaceId() { return originPlaceId; }
    public void setOriginPlaceId(String originPlaceId) { this.originPlaceId = originPlaceId; }
    public String getDestinationPlaceId() { return destinationPlaceId; }
    public void setDestinationPlaceId(String destinationPlaceId) { this.destinationPlaceId = destinationPlaceId; }
}
