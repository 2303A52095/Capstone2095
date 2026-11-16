package com.sruniversity.smartroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "predictions")
public class PredictionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "route_identifier")
    private String routeIdentifier;

    @Column(name = "predicted_travel_time")
    private Double predictedTravelTime;

    @Column(name = "congestion_level")
    private String congestionLevel;

    private Double confidence;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public PredictionEntity() {}

    public PredictionEntity(Long id, String routeIdentifier, Double predictedTravelTime, String congestionLevel, Double confidence, LocalDateTime createdAt) {
        this.id = id;
        this.routeIdentifier = routeIdentifier;
        this.predictedTravelTime = predictedTravelTime;
        this.congestionLevel = congestionLevel;
        this.confidence = confidence;
        this.createdAt = createdAt;
    }

    public static PredictionEntityBuilder builder() {
        return new PredictionEntityBuilder();
    }

    public static class PredictionEntityBuilder {
        private Long id;
        private String routeIdentifier;
        private Double predictedTravelTime;
        private String congestionLevel;
        private Double confidence;
        private LocalDateTime createdAt;

        public PredictionEntityBuilder id(Long id) { this.id = id; return this; }
        public PredictionEntityBuilder routeIdentifier(String routeIdentifier) { this.routeIdentifier = routeIdentifier; return this; }
        public PredictionEntityBuilder predictedTravelTime(Double predictedTravelTime) { this.predictedTravelTime = predictedTravelTime; return this; }
        public PredictionEntityBuilder congestionLevel(String congestionLevel) { this.congestionLevel = congestionLevel; return this; }
        public PredictionEntityBuilder confidence(Double confidence) { this.confidence = confidence; return this; }
        public PredictionEntityBuilder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }
        public PredictionEntity build() { return new PredictionEntity(id, routeIdentifier, predictedTravelTime, congestionLevel, confidence, createdAt); }
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getRouteIdentifier() { return routeIdentifier; }
    public void setRouteIdentifier(String routeIdentifier) { this.routeIdentifier = routeIdentifier; }
    public Double getPredictedTravelTime() { return predictedTravelTime; }
    public void setPredictedTravelTime(Double predictedTravelTime) { this.predictedTravelTime = predictedTravelTime; }
    public String getCongestionLevel() { return congestionLevel; }
    public void setCongestionLevel(String congestionLevel) { this.congestionLevel = congestionLevel; }
    public Double getConfidence() { return confidence; }
    public void setConfidence(Double confidence) { this.confidence = confidence; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
