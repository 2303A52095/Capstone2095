package com.sruniversity.smartroute.dto;

public class MLPredictRequest {
    private Double distance;
    private Integer hour;
    private Integer dayOfWeek;
    private Double historicalTravelTime;
    private String trafficLevel;

    public MLPredictRequest() {}

    public MLPredictRequest(Double distance, Integer hour, Integer dayOfWeek, Double historicalTravelTime, String trafficLevel) {
        this.distance = distance;
        this.hour = hour;
        this.dayOfWeek = dayOfWeek;
        this.historicalTravelTime = historicalTravelTime;
        this.trafficLevel = trafficLevel;
    }

    public static MLPredictRequestBuilder builder() {
        return new MLPredictRequestBuilder();
    }

    public static class MLPredictRequestBuilder {
        private Double distance;
        private Integer hour;
        private Integer dayOfWeek;
        private Double historicalTravelTime;
        private String trafficLevel;

        public MLPredictRequestBuilder distance(Double distance) { this.distance = distance; return this; }
        public MLPredictRequestBuilder hour(Integer hour) { this.hour = hour; return this; }
        public MLPredictRequestBuilder dayOfWeek(Integer dayOfWeek) { this.dayOfWeek = dayOfWeek; return this; }
        public MLPredictRequestBuilder historicalTravelTime(Double historicalTravelTime) { this.historicalTravelTime = historicalTravelTime; return this; }
        public MLPredictRequestBuilder trafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; return this; }
        public MLPredictRequest build() { return new MLPredictRequest(distance, hour, dayOfWeek, historicalTravelTime, trafficLevel); }
    }

    public Double getDistance() { return distance; }
    public void setDistance(Double distance) { this.distance = distance; }
    public Integer getHour() { return hour; }
    public void setHour(Integer hour) { this.hour = hour; }
    public Integer getDayOfWeek() { return dayOfWeek; }
    public void setDayOfWeek(Integer dayOfWeek) { this.dayOfWeek = dayOfWeek; }
    public Double getHistoricalTravelTime() { return historicalTravelTime; }
    public void setHistoricalTravelTime(Double historicalTravelTime) { this.historicalTravelTime = historicalTravelTime; }
    public String getTrafficLevel() { return trafficLevel; }
    public void setTrafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; }
}
