package com.sruniversity.smartroute.repository;

import com.sruniversity.smartroute.entity.SavedPlace;
import com.sruniversity.smartroute.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SavedPlaceRepository extends JpaRepository<SavedPlace, Long> {
    List<SavedPlace> findByUser(User user);
    void deleteByUserAndId(User user, Long id);
}
