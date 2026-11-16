package com.sruniversity.smartroute.repository;

import com.sruniversity.smartroute.entity.RouteHistory;
import com.sruniversity.smartroute.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RouteHistoryRepository extends JpaRepository<RouteHistory, Long> {
    List<RouteHistory> findByUserOrderByCreatedAtDesc(User user);
    List<RouteHistory> findTop20ByOrderByCreatedAtDesc();
}
