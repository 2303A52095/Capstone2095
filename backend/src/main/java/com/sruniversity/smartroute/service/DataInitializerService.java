package com.sruniversity.smartroute.service;

import com.sruniversity.smartroute.entity.*;
import com.sruniversity.smartroute.repository.*;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;

@Service
public class DataInitializerService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DestinationRepository destinationRepository;

    @Autowired
    private UserPreferencesRepository userPreferencesRepository;

    @Autowired
    private TrafficHistoryRepository trafficHistoryRepository;

    @PostConstruct
    public void seedInitialData() {
        if (userRepository.count() == 0) {
            User user1 = User.builder()
                    .employeeId("SRU-FAC-101")
                    .name("Dr. K. Ramakrishna")
                    .department("Computer Science & Engineering")
                    .email("ramakrishna.k@sru.edu.in")
                    .role("Professor")
                    .build();

            User user2 = User.builder()
                    .employeeId("SRU-FAC-204")
                    .name("Dr. S. Anitha")
                    .department("AIML & Data Science")
                    .email("anitha.s@sru.edu.in")
                    .role("Associate Professor")
                    .build();

            userRepository.saveAll(Arrays.asList(user1, user2));

            userPreferencesRepository.save(UserPreferences.builder()
                    .user(user1)
                    .avoidTolls(false)
                    .avoidHighways(false)
                    .preferredRouteType("FASTEST")
                    .preferredDestination("Hanamkonda Bus Station")
                    .preferredTravelTime(17)
                    .build());

            destinationRepository.saveAll(Arrays.asList(
                    Destination.builder().user(user1).destinationName("Hanamkonda Bus Station").latitude(18.002996).longitude(79.566999).build(),
                    Destination.builder().user(user1).destinationName("Kazipet Junction").latitude(17.974963).longitude(79.511142).build(),
                    Destination.builder().user(user1).destinationName("Warangal Railway Station").latitude(17.973181).longitude(79.605590).build(),
                    Destination.builder().user(user1).destinationName("NIT Warangal").latitude(17.983900).longitude(79.531200).build(),
                    Destination.builder().user(user1).destinationName("Kakatiya University").latitude(18.032600).longitude(79.544100).build(),
                    Destination.builder().user(user1).destinationName("Bhadrakali Temple").latitude(17.994400).longitude(79.574600).build(),
                    Destination.builder().user(user1).destinationName("Warangal Fort").latitude(17.954700).longitude(79.616300).build(),
                    Destination.builder().user(user1).destinationName("Thousand Pillar Temple").latitude(18.004100).longitude(79.574200).build(),
                    Destination.builder().user(user1).destinationName("MGM Hospital").latitude(17.995000).longitude(79.593500).build(),
                    Destination.builder().user(user1).destinationName("Ramappa Temple, Palampet").latitude(18.259200).longitude(79.943100).build(),
                    Destination.builder().user(user1).destinationName("Laknavaram Lake & Suspension Bridge").latitude(18.156500).longitude(80.052800).build(),
                    Destination.builder().user(user1).destinationName("Pakhal Lake & Wildlife Sanctuary").latitude(17.962500).longitude(79.992800).build(),
                    Destination.builder().user(user1).destinationName("Medaram Sammakka Sarakka Temple").latitude(18.283300).longitude(80.250000).build(),
                    Destination.builder().user(user1).destinationName("Kakatiya Zoological Park (Vana Vigyan)").latitude(17.989200).longitude(79.562000).build(),
                    Destination.builder().user(user1).destinationName("Karimnagar Collectorate & Bus Station").latitude(18.438600).longitude(79.128800).build(),
                    Destination.builder().user(user1).destinationName("Khammam Bus Station").latitude(17.247300).longitude(80.151400).build(),
                    Destination.builder().user(user1).destinationName("Jangaon Town & Station").latitude(17.721400).longitude(79.162300).build(),
                    Destination.builder().user(user1).destinationName("Kaleshwaram Temple & Project").latitude(18.814400).longitude(79.907800).build(),
                    Destination.builder().user(user1).destinationName("HITEC City / Financial District, Hyderabad").latitude(17.443500).longitude(78.377200).build(),
                    Destination.builder().user(user1).destinationName("Hyderabad (Uppal / Secunderabad)").latitude(17.385044).longitude(78.486671).build(),
                    Destination.builder().user(user1).destinationName("Hyderabad RGIA Airport").latitude(17.240300).longitude(78.429400).build(),
                    Destination.builder().user(user1).destinationName("Yadagirigutta Sri Lakshmi Narasimha Swamy Temple").latitude(17.589800).longitude(78.939800).build(),
                    Destination.builder().user(user1).destinationName("Dharmasagar Reservoir & Eco Park").latitude(18.005000).longitude(79.431000).build(),
                    Destination.builder().user(user1).destinationName("Inavolu Mallikarjuna Swamy Temple").latitude(17.902200).longitude(79.584700).build(),
                    Destination.builder().user(user1).destinationName("KITS Warangal (Kakatiya Institute of Technology & Science)").latitude(18.066000).longitude(79.522000).build(),
                    Destination.builder().user(user1).destinationName("Ghanpur Group of Temples (Kota Gullu)").latitude(18.271000).longitude(79.742000).build(),
                    Destination.builder().user(user1).destinationName("Waddepally Lake & Tank Bund").latitude(18.016200).longitude(79.536400).build()
            ));

            System.out.println("[DataInit] Seeded SR University users and default destinations.");
        }

        if (trafficHistoryRepository.count() == 0) {
            trafficHistoryRepository.saveAll(Arrays.asList(
                    TrafficHistory.builder().routeIdentifier("NH 563 Karimnagar-Warangal Hwy").trafficLevel("LOW").averageSpeed(52.0).travelTime(18.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Hasanparthy Main Chowrasta").trafficLevel("MODERATE").averageSpeed(34.0).travelTime(24.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Kakatiya University 100ft Road").trafficLevel("LOW").averageSpeed(46.0).travelTime(16.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Naimnagar Junction").trafficLevel("MODERATE").averageSpeed(28.0).travelTime(28.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Waddepally Lake Bypass").trafficLevel("LOW").averageSpeed(42.0).travelTime(20.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Hanamkonda Bus Stand Area").trafficLevel("HEAVY").averageSpeed(18.0).travelTime(35.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Subedari Collectorate Circle").trafficLevel("MODERATE").averageSpeed(30.0).travelTime(26.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("NIT Warangal Main Gate (NH 163)").trafficLevel("MODERATE").averageSpeed(32.0).travelTime(27.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Kazipet Railway Station Road").trafficLevel("HEAVY").averageSpeed(20.0).travelTime(36.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Hunter Road Zoo Corridor").trafficLevel("LOW").averageSpeed(44.0).travelTime(22.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Mulugu Highway Laknavaram Cross").trafficLevel("LOW").averageSpeed(58.0).travelTime(45.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("Narsampet-Pakhal Sanctuary Link").trafficLevel("LOW").averageSpeed(50.0).travelTime(38.0).timestamp(LocalDateTime.now()).build(),
                    TrafficHistory.builder().routeIdentifier("MGM Hospital Junction").trafficLevel("HEAVY").averageSpeed(16.0).travelTime(38.0).timestamp(LocalDateTime.now()).build()
            ));
            System.out.println("[DataInit] Seeded initial traffic telemetry.");
        }
    }
}
