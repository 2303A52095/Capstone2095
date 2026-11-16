package com.sruniversity.smartroute.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "user_preferences")
public class UserPreferences {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", unique = true)
    private User user;

    @Column(name = "avoid_tolls")
    private Boolean avoidTolls;

    @Column(name = "avoid_highways")
    private Boolean avoidHighways;

    @Column(name = "preferred_route_type")
    private String preferredRouteType;

    @Column(name = "preferred_destination")
    private String preferredDestination;

    @Column(name = "preferred_travel_time")
    private Integer preferredTravelTime;

    public UserPreferences() {}

    public UserPreferences(Long id, User user, Boolean avoidTolls, Boolean avoidHighways, String preferredRouteType, String preferredDestination, Integer preferredTravelTime) {
        this.id = id;
        this.user = user;
        this.avoidTolls = avoidTolls;
        this.avoidHighways = avoidHighways;
        this.preferredRouteType = preferredRouteType;
        this.preferredDestination = preferredDestination;
        this.preferredTravelTime = preferredTravelTime;
    }

    public static UserPreferencesBuilder builder() {
        return new UserPreferencesBuilder();
    }

    public static class UserPreferencesBuilder {
        private Long id;
        private User user;
        private Boolean avoidTolls;
        private Boolean avoidHighways;
        private String preferredRouteType;
        private String preferredDestination;
        private Integer preferredTravelTime;

        public UserPreferencesBuilder id(Long id) { this.id = id; return this; }
        public UserPreferencesBuilder user(User user) { this.user = user; return this; }
        public UserPreferencesBuilder avoidTolls(Boolean avoidTolls) { this.avoidTolls = avoidTolls; return this; }
        public UserPreferencesBuilder avoidHighways(Boolean avoidHighways) { this.avoidHighways = avoidHighways; return this; }
        public UserPreferencesBuilder preferredRouteType(String preferredRouteType) { this.preferredRouteType = preferredRouteType; return this; }
        public UserPreferencesBuilder preferredDestination(String preferredDestination) { this.preferredDestination = preferredDestination; return this; }
        public UserPreferencesBuilder preferredTravelTime(Integer preferredTravelTime) { this.preferredTravelTime = preferredTravelTime; return this; }
        public UserPreferences build() { return new UserPreferences(id, user, avoidTolls, avoidHighways, preferredRouteType, preferredDestination, preferredTravelTime); }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Boolean getAvoidTolls() { return avoidTolls; }
    public void setAvoidTolls(Boolean avoidTolls) { this.avoidTolls = avoidTolls; }
    public Boolean getAvoidHighways() { return avoidHighways; }
    public void setAvoidHighways(Boolean avoidHighways) { this.avoidHighways = avoidHighways; }
    public String getPreferredRouteType() { return preferredRouteType; }
    public void setPreferredRouteType(String preferredRouteType) { this.preferredRouteType = preferredRouteType; }
    public String getPreferredDestination() { return preferredDestination; }
    public void setPreferredDestination(String preferredDestination) { this.preferredDestination = preferredDestination; }
    public Integer getPreferredTravelTime() { return preferredTravelTime; }
    public void setPreferredTravelTime(Integer preferredTravelTime) { this.preferredTravelTime = preferredTravelTime; }
}
