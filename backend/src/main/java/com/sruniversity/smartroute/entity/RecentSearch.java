package com.sruniversity.smartroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "recent_searches")
public class RecentSearch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "place_name", nullable = false)
    private String placeName;

    @Column(name = "place_id")
    private String placeId;

    private Double latitude;
    private Double longitude;

    @Column(name = "searched_at")
    private LocalDateTime searchedAt;

    public RecentSearch() {}

    public RecentSearch(Long id, User user, String placeName, String placeId, Double latitude, Double longitude, LocalDateTime searchedAt) {
        this.id = id;
        this.user = user;
        this.placeName = placeName;
        this.placeId = placeId;
        this.latitude = latitude;
        this.longitude = longitude;
        this.searchedAt = searchedAt;
    }

    public static RecentSearchBuilder builder() {
        return new RecentSearchBuilder();
    }

    public static class RecentSearchBuilder {
        private Long id;
        private User user;
        private String placeName;
        private String placeId;
        private Double latitude;
        private Double longitude;
        private LocalDateTime searchedAt;

        public RecentSearchBuilder id(Long id) { this.id = id; return this; }
        public RecentSearchBuilder user(User user) { this.user = user; return this; }
        public RecentSearchBuilder placeName(String placeName) { this.placeName = placeName; return this; }
        public RecentSearchBuilder placeId(String placeId) { this.placeId = placeId; return this; }
        public RecentSearchBuilder latitude(Double latitude) { this.latitude = latitude; return this; }
        public RecentSearchBuilder longitude(Double longitude) { this.longitude = longitude; return this; }
        public RecentSearchBuilder searchedAt(LocalDateTime searchedAt) { this.searchedAt = searchedAt; return this; }
        public RecentSearch build() { return new RecentSearch(id, user, placeName, placeId, latitude, longitude, searchedAt); }
    }

    @PrePersist
    protected void onCreate() {
        if (searchedAt == null) searchedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getPlaceName() { return placeName; }
    public void setPlaceName(String placeName) { this.placeName = placeName; }
    public String getPlaceId() { return placeId; }
    public void setPlaceId(String placeId) { this.placeId = placeId; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public LocalDateTime getSearchedAt() { return searchedAt; }
    public void setSearchedAt(LocalDateTime searchedAt) { this.searchedAt = searchedAt; }
}
