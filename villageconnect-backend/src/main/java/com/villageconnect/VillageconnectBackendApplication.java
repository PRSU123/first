package com.villageconnect;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class VillageconnectBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(VillageconnectBackendApplication.class, args);
	}

}