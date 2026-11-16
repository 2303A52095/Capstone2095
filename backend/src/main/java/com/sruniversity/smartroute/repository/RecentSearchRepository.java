package com.sruniversity.smartroute.repository;

import com.sruniversity.smartroute.entity.RecentSearch;
import com.sruniversity.smartroute.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface RecentSearchRepository extends JpaRepository<RecentSearch, Long> {
    List<RecentSearch> findByUserOrderBySearchedAtDesc(User user);
    List<RecentSearch> findTop10ByUserOrderBySearchedAtDesc(User user);

    @Query("SELECT r.placeName, COUNT(r) as freq FROM RecentSearch r WHERE r.user = :user GROUP BY r.placeName ORDER BY freq DESC")
    List<Object[]> findFrequentDestinationsByUser(User user);

    @Transactional
    @Modifying
    void deleteByUser(User user);
}
