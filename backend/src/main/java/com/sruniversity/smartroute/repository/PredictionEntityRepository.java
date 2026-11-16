package com.sruniversity.smartroute.repository;

import com.sruniversity.smartroute.entity.PredictionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PredictionEntityRepository extends JpaRepository<PredictionEntity, Long> {
    List<PredictionEntity> findByRouteIdentifier(String routeIdentifier);
}
