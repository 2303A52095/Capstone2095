package com.sruniversity.smartroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "route_history")
public class RouteHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private String source;
    private String destination;
    private Double distance;
    private Double duration;

    @Column(name = "traffic_duration")
    private Double trafficDuration;

    private Boolean recommended;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public RouteHistory() {}

    public RouteHistory(Long id, User user, String source, String destination, Double distance, Double duration, Double trafficDuration, Boolean recommended, LocalDateTime createdAt) {
        this.id = id;
        this.user = user;
        this.source = source;
        this.destination = destination;
        this.distance = distance;
        this.duration = duration;
        this.trafficDuration = trafficDuration;
        this.recommended = recommended;
        this.createdAt = createdAt;
    }

    public static RouteHistoryBuilder builder() {
        return new RouteHistoryBuilder();
    }

    public static class RouteHistoryBuilder {
        private Long id;
        private User user;
        private String source;
        private String destination;
        private Double distance;
        private Double duration;
        private Double trafficDuration;
        private Boolean recommended;
        private LocalDateTime createdAt;

        public RouteHistoryBuilder id(Long id) { this.id = id; return this; }
        public RouteHistoryBuilder user(User user) { this.user = user; return this; }
        public RouteHistoryBuilder source(String source) { this.source = source; return this; }
        public RouteHistoryBuilder destination(String destination) { this.destination = destination; return this; }
        public RouteHistoryBuilder distance(Double distance) { this.distance = distance; return this; }
        public RouteHistoryBuilder duration(Double duration) { this.duration = duration; return this; }
        public RouteHistoryBuilder trafficDuration(Double trafficDuration) { this.trafficDuration = trafficDuration; return this; }
        public RouteHistoryBuilder recommended(Boolean recommended) { this.recommended = recommended; return this; }
        public RouteHistoryBuilder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }
        public RouteHistory build() { return new RouteHistory(id, user, source, destination, distance, duration, trafficDuration, recommended, createdAt); }
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public Double getDistance() { return distance; }
    public void setDistance(Double distance) { this.distance = distance; }
    public Double getDuration() { return duration; }
    public void setDuration(Double duration) { this.duration = duration; }
    public Double getTrafficDuration() { return trafficDuration; }
    public void setTrafficDuration(Double trafficDuration) { this.trafficDuration = trafficDuration; }
    public Boolean getRecommended() { return recommended; }
    public void setRecommended(Boolean recommended) { this.recommended = recommended; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
