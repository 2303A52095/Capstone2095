package com.sruniversity.smartroute.service;

import com.sruniversity.smartroute.dto.UserPreferencesDTO;
import com.sruniversity.smartroute.entity.User;
import com.sruniversity.smartroute.entity.UserPreferences;
import com.sruniversity.smartroute.repository.UserPreferencesRepository;
import com.sruniversity.smartroute.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserPreferencesRepository userPreferencesRepository;

    public User getSraapMockUserProfile() {
        return userRepository.findByEmployeeId("SRU-FAC-101").orElseGet(() -> {
            User newUser = User.builder()
                    .employeeId("SRU-FAC-101")
                    .name("Dr. K. Ramakrishna")
                    .department("Computer Science & Engineering")
                    .email("ramakrishna.k@sru.edu.in")
                    .role("Professor")
                    .build();
            User saved = userRepository.save(newUser);

            UserPreferences prefs = UserPreferences.builder()
                    .user(saved)
                    .avoidTolls(false)
                    .avoidHighways(false)
                    .preferredRouteType("FASTEST")
                    .preferredDestination("Hanamkonda Bus Station")
                    .preferredTravelTime(17)
                    .build();
            userPreferencesRepository.save(prefs);

            return saved;
        });
    }

    public UserPreferencesDTO getUserPreferences(String employeeId) {
        User user = getSraapMockUserProfile();
        Optional<UserPreferences> opt = userPreferencesRepository.findByUser(user);

        UserPreferences prefs = opt.orElseGet(() -> UserPreferences.builder()
                .user(user)
                .avoidTolls(false)
                .avoidHighways(false)
                .preferredRouteType("FASTEST")
                .preferredDestination("Hanamkonda Bus Station")
                .preferredTravelTime(17)
                .build());

        return UserPreferencesDTO.builder()
                .employeeId(user.getEmployeeId())
                .avoidTolls(Boolean.TRUE.equals(prefs.getAvoidTolls()))
                .avoidHighways(Boolean.TRUE.equals(prefs.getAvoidHighways()))
                .preferredRouteType(prefs.getPreferredRouteType())
                .preferredDestination(prefs.getPreferredDestination())
                .preferredTravelTime(prefs.getPreferredTravelTime())
                .build();
    }

    public UserPreferencesDTO updateUserPreferences(UserPreferencesDTO dto) {
        User user = getSraapMockUserProfile();
        UserPreferences prefs = userPreferencesRepository.findByUser(user)
                .orElse(UserPreferences.builder().user(user).build());

        if (dto.getAvoidTolls() != null) prefs.setAvoidTolls(dto.getAvoidTolls());
        if (dto.getAvoidHighways() != null) prefs.setAvoidHighways(dto.getAvoidHighways());
        if (dto.getPreferredRouteType() != null) prefs.setPreferredRouteType(dto.getPreferredRouteType());
        if (dto.getPreferredDestination() != null) prefs.setPreferredDestination(dto.getPreferredDestination());
        if (dto.getPreferredTravelTime() != null) prefs.setPreferredTravelTime(dto.getPreferredTravelTime());

        UserPreferences saved = userPreferencesRepository.save(prefs);

        return UserPreferencesDTO.builder()
                .employeeId(user.getEmployeeId())
                .avoidTolls(saved.getAvoidTolls())
                .avoidHighways(saved.getAvoidHighways())
                .preferredRouteType(saved.getPreferredRouteType())
                .preferredDestination(saved.getPreferredDestination())
                .preferredTravelTime(saved.getPreferredTravelTime())
                .build();
    }
}
