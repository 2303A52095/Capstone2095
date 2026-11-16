package com.sruniversity.smartroute.repository;

import com.sruniversity.smartroute.entity.TrafficHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TrafficHistoryRepository extends JpaRepository<TrafficHistory, Long> {
    List<TrafficHistory> findTop10ByOrderByTimestampDesc();
    List<TrafficHistory> findByRouteIdentifier(String routeIdentifier);
}
