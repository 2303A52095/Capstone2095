package com.sruniversity.smartroute.dto;

public class MLPredictResponse {
    private Double predictedTravelTime;
    private String congestionLevel;
    private String trafficLevel;
    private Double confidence;

    public MLPredictResponse() {}

    public MLPredictResponse(Double predictedTravelTime, String congestionLevel, String trafficLevel, Double confidence) {
        this.predictedTravelTime = predictedTravelTime;
        this.congestionLevel = congestionLevel;
        this.trafficLevel = trafficLevel;
        this.confidence = confidence;
    }

    public static MLPredictResponseBuilder builder() {
        return new MLPredictResponseBuilder();
    }

    public static class MLPredictResponseBuilder {
        private Double predictedTravelTime;
        private String congestionLevel;
        private String trafficLevel;
        private Double confidence;

        public MLPredictResponseBuilder predictedTravelTime(Double predictedTravelTime) { this.predictedTravelTime = predictedTravelTime; return this; }
        public MLPredictResponseBuilder congestionLevel(String congestionLevel) { this.congestionLevel = congestionLevel; return this; }
        public MLPredictResponseBuilder trafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; return this; }
        public MLPredictResponseBuilder confidence(Double confidence) { this.confidence = confidence; return this; }
        public MLPredictResponse build() { return new MLPredictResponse(predictedTravelTime, congestionLevel, trafficLevel, confidence); }
    }

    public Double getPredictedTravelTime() { return predictedTravelTime; }
    public void setPredictedTravelTime(Double predictedTravelTime) { this.predictedTravelTime = predictedTravelTime; }
    public String getCongestionLevel() { return congestionLevel; }
    public void setCongestionLevel(String congestionLevel) { this.congestionLevel = congestionLevel; }
    public String getTrafficLevel() { return trafficLevel; }
    public void setTrafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; }
    public Double getConfidence() { return confidence; }
    public void setConfidence(Double confidence) { this.confidence = confidence; }
}
