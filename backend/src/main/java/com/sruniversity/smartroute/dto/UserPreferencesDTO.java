package com.sruniversity.smartroute.dto;

public class UserPreferencesDTO {
    private String employeeId;
    private Boolean avoidTolls;
    private Boolean avoidHighways;
    private String preferredRouteType;
    private String preferredDestination;
    private Integer preferredTravelTime;

    public UserPreferencesDTO() {}

    public UserPreferencesDTO(String employeeId, Boolean avoidTolls, Boolean avoidHighways, String preferredRouteType, String preferredDestination, Integer preferredTravelTime) {
        this.employeeId = employeeId;
        this.avoidTolls = avoidTolls;
        this.avoidHighways = avoidHighways;
        this.preferredRouteType = preferredRouteType;
        this.preferredDestination = preferredDestination;
        this.preferredTravelTime = preferredTravelTime;
    }

    public static UserPreferencesDTOBuilder builder() {
        return new UserPreferencesDTOBuilder();
    }

    public static class UserPreferencesDTOBuilder {
        private String employeeId;
        private Boolean avoidTolls;
        private Boolean avoidHighways;
        private String preferredRouteType;
        private String preferredDestination;
        private Integer preferredTravelTime;

        public UserPreferencesDTOBuilder employeeId(String employeeId) { this.employeeId = employeeId; return this; }
        public UserPreferencesDTOBuilder avoidTolls(Boolean avoidTolls) { this.avoidTolls = avoidTolls; return this; }
        public UserPreferencesDTOBuilder avoidHighways(Boolean avoidHighways) { this.avoidHighways = avoidHighways; return this; }
        public UserPreferencesDTOBuilder preferredRouteType(String preferredRouteType) { this.preferredRouteType = preferredRouteType; return this; }
        public UserPreferencesDTOBuilder preferredDestination(String preferredDestination) { this.preferredDestination = preferredDestination; return this; }
        public UserPreferencesDTOBuilder preferredTravelTime(Integer preferredTravelTime) { this.preferredTravelTime = preferredTravelTime; return this; }
        public UserPreferencesDTO build() { return new UserPreferencesDTO(employeeId, avoidTolls, avoidHighways, preferredRouteType, preferredDestination, preferredTravelTime); }
    }

    public String getEmployeeId() { return employeeId; }
    public void setEmployeeId(String employeeId) { this.employeeId = employeeId; }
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
