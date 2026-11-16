package com.sruniversity.smartroute.repository;

import com.sruniversity.smartroute.entity.Destination;
import com.sruniversity.smartroute.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DestinationRepository extends JpaRepository<Destination, Long> {
    List<Destination> findByUser(User user);
}
