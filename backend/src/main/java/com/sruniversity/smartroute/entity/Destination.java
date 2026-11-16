package com.sruniversity.smartroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "destinations")
public class Destination {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "destination_name", nullable = false)
    private String destinationName;

    private Double latitude;
    private Double longitude;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public Destination() {}

    public Destination(Long id, User user, String destinationName, Double latitude, Double longitude, LocalDateTime createdAt) {
        this.id = id;
        this.user = user;
        this.destinationName = destinationName;
        this.latitude = latitude;
        this.longitude = longitude;
        this.createdAt = createdAt;
    }

    public static DestinationBuilder builder() {
        return new DestinationBuilder();
    }

    public static class DestinationBuilder {
        private Long id;
        private User user;
        private String destinationName;
        private Double latitude;
        private Double longitude;
        private LocalDateTime createdAt;

        public DestinationBuilder id(Long id) { this.id = id; return this; }
        public DestinationBuilder user(User user) { this.user = user; return this; }
        public DestinationBuilder destinationName(String destinationName) { this.destinationName = destinationName; return this; }
        public DestinationBuilder latitude(Double latitude) { this.latitude = latitude; return this; }
        public DestinationBuilder longitude(Double longitude) { this.longitude = longitude; return this; }
        public DestinationBuilder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }
        public Destination build() { return new Destination(id, user, destinationName, latitude, longitude, createdAt); }
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getDestinationName() { return destinationName; }
    public void setDestinationName(String destinationName) { this.destinationName = destinationName; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
