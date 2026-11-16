package com.sruniversity.smartroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "traffic_history")
public class TrafficHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "route_identifier")
    private String routeIdentifier;

    @Column(name = "traffic_level")
    private String trafficLevel;

    @Column(name = "average_speed")
    private Double averageSpeed;

    @Column(name = "travel_time")
    private Double travelTime;

    private LocalDateTime timestamp;

    public TrafficHistory() {}

    public TrafficHistory(Long id, String routeIdentifier, String trafficLevel, Double averageSpeed, Double travelTime, LocalDateTime timestamp) {
        this.id = id;
        this.routeIdentifier = routeIdentifier;
        this.trafficLevel = trafficLevel;
        this.averageSpeed = averageSpeed;
        this.travelTime = travelTime;
        this.timestamp = timestamp;
    }

    public static TrafficHistoryBuilder builder() {
        return new TrafficHistoryBuilder();
    }

    public static class TrafficHistoryBuilder {
        private Long id;
        private String routeIdentifier;
        private String trafficLevel;
        private Double averageSpeed;
        private Double travelTime;
        private LocalDateTime timestamp;

        public TrafficHistoryBuilder id(Long id) { this.id = id; return this; }
        public TrafficHistoryBuilder routeIdentifier(String routeIdentifier) { this.routeIdentifier = routeIdentifier; return this; }
        public TrafficHistoryBuilder trafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; return this; }
        public TrafficHistoryBuilder averageSpeed(Double averageSpeed) { this.averageSpeed = averageSpeed; return this; }
        public TrafficHistoryBuilder travelTime(Double travelTime) { this.travelTime = travelTime; return this; }
        public TrafficHistoryBuilder timestamp(LocalDateTime timestamp) { this.timestamp = timestamp; return this; }
        public TrafficHistory build() { return new TrafficHistory(id, routeIdentifier, trafficLevel, averageSpeed, travelTime, timestamp); }
    }

    @PrePersist
    protected void onCreate() {
        if (timestamp == null) timestamp = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getRouteIdentifier() { return routeIdentifier; }
    public void setRouteIdentifier(String routeIdentifier) { this.routeIdentifier = routeIdentifier; }
    public String getTrafficLevel() { return trafficLevel; }
    public void setTrafficLevel(String trafficLevel) { this.trafficLevel = trafficLevel; }
    public Double getAverageSpeed() { return averageSpeed; }
    public void setAverageSpeed(Double averageSpeed) { this.averageSpeed = averageSpeed; }
    public Double getTravelTime() { return travelTime; }
    public void setTravelTime(Double travelTime) { this.travelTime = travelTime; }
    public LocalDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
}
