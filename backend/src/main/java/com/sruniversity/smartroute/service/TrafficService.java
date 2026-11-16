package com.sruniversity.smartroute.service;

import com.sruniversity.smartroute.entity.TrafficHistory;
import com.sruniversity.smartroute.repository.TrafficHistoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class TrafficService {

    @Autowired
    private TrafficHistoryRepository trafficHistoryRepository;

    public List<TrafficHistory> getRecentTrafficFeeds() {
        List<TrafficHistory> feeds = trafficHistoryRepository.findTop10ByOrderByTimestampDesc();
        if (feeds.isEmpty()) {
            return generateInitialTrafficFeeds();
        }
        return feeds;
    }

    public List<TrafficHistory> getAllTrafficHistory() {
        return trafficHistoryRepository.findAll();
    }

    public List<TrafficHistory> generateInitialTrafficFeeds() {
        List<TrafficHistory> initial = Arrays.asList(
                TrafficHistory.builder().routeIdentifier("NH 563 Karimnagar-Warangal Hwy").trafficLevel("LOW").averageSpeed(52.0).travelTime(18.0).timestamp(LocalDateTime.now()).build(),
                TrafficHistory.builder().routeIdentifier("Hasanparthy Main Chowrasta").trafficLevel("MODERATE").averageSpeed(34.0).travelTime(24.0).timestamp(LocalDateTime.now()).build(),
                TrafficHistory.builder().routeIdentifier("Naimnagar Junction").trafficLevel("MODERATE").averageSpeed(28.0).travelTime(28.0).timestamp(LocalDateTime.now()).build(),
                TrafficHistory.builder().routeIdentifier("Hanamkonda Bus Stand Area").trafficLevel("HEAVY").averageSpeed(18.0).travelTime(35.0).timestamp(LocalDateTime.now()).build(),
                TrafficHistory.builder().routeIdentifier("NIT Campus Link Road").trafficLevel("LOW").averageSpeed(48.0).travelTime(20.0).timestamp(LocalDateTime.now()).build(),
                TrafficHistory.builder().routeIdentifier("District Collectorate & Station Road").trafficLevel("MODERATE").averageSpeed(30.0).travelTime(32.0).timestamp(LocalDateTime.now()).build()
        );
        return trafficHistoryRepository.saveAll(initial);
    }
}
