package com.sruniversity.smartroute.repository;

import com.sruniversity.smartroute.entity.User;
import com.sruniversity.smartroute.entity.UserPreferences;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserPreferencesRepository extends JpaRepository<UserPreferences, Long> {
    Optional<UserPreferences> findByUser(User user);
    Optional<UserPreferences> findByUser_EmployeeId(String employeeId);
}
