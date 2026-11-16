package com.sruniversity.smartroute;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class SmartRouteApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartRouteApplication.class, args);
        System.out.println("==================================================================");
        System.out.println("SMART ROUTE • SR UNIVERSITY (Hanamkonda, Telangana)");
        System.out.println("AI-Powered Traffic & Route Recommendation System Started");
        System.out.println("Dashboard URL: http://localhost:8080");
        System.out.println("H2 Console:    http://localhost:8080/h2-console");
        System.out.println("==================================================================");
    }
}
