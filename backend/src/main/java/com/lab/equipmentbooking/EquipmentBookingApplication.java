package com.lab.equipmentbooking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class EquipmentBookingApplication {

    public static void main(String[] args) {
        SpringApplication.run(EquipmentBookingApplication.class, args);
    }
}