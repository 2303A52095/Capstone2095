package com.sruniversity.smartroute.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "saved_places")
public class SavedPlace {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private String name;

    @Column(name = "place_id")
    private String placeId;

    private Double latitude;
    private Double longitude;

    private String address;

    public SavedPlace() {}

    public SavedPlace(Long id, User user, String name, String placeId, Double latitude, Double longitude, String address) {
        this.id = id;
        this.user = user;
        this.name = name;
        this.placeId = placeId;
        this.latitude = latitude;
        this.longitude = longitude;
        this.address = address;
    }

    public static SavedPlaceBuilder builder() {
        return new SavedPlaceBuilder();
    }

    public static class SavedPlaceBuilder {
        private Long id;
        private User user;
        private String name;
        private String placeId;
        private Double latitude;
        private Double longitude;
        private String address;

        public SavedPlaceBuilder id(Long id) { this.id = id; return this; }
        public SavedPlaceBuilder user(User user) { this.user = user; return this; }
        public SavedPlaceBuilder name(String name) { this.name = name; return this; }
        public SavedPlaceBuilder placeId(String placeId) { this.placeId = placeId; return this; }
        public SavedPlaceBuilder latitude(Double latitude) { this.latitude = latitude; return this; }
        public SavedPlaceBuilder longitude(Double longitude) { this.longitude = longitude; return this; }
        public SavedPlaceBuilder address(String address) { this.address = address; return this; }
        public SavedPlace build() { return new SavedPlace(id, user, name, placeId, latitude, longitude, address); }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPlaceId() { return placeId; }
    public void setPlaceId(String placeId) { this.placeId = placeId; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
}
