package com.villageconnect.controller;

import com.villageconnect.entity.SosAlert;
import com.villageconnect.service.HealthSafetyService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/health")
public class HealthSafetyController {

    private final HealthSafetyService healthSafetyService;

    public HealthSafetyController(HealthSafetyService healthSafetyService) {
        this.healthSafetyService = healthSafetyService;
    }

    @PostMapping("/sos")
    public ResponseEntity<String> triggerSos(
            @RequestParam String emergencyType,
            @RequestParam String location,
            @RequestParam String description
    ) {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        healthSafetyService.triggerSos(phone, emergencyType, location, description);
        return ResponseEntity.ok("SOS Alert successfully broadcasted to entire village!");
    }

    @GetMapping("/sos/village/{villageId}")
    public ResponseEntity<List<SosAlert>> getVillageEmergencies(@PathVariable Long villageId) {
        return ResponseEntity.ok(healthSafetyService.getVillageEmergencies(villageId));
    }

    @GetMapping("/sos/village/{villageId}/active")
    public ResponseEntity<List<SosAlert>> getActiveEmergencies(@PathVariable Long villageId) {
        return ResponseEntity.ok(healthSafetyService.getActiveEmergencies(villageId));
    }

    @PutMapping("/sos/{id}/resolve")
    @PreAuthorize("hasRole('PANCHAYAT_ADMIN')")
    public ResponseEntity<SosAlert> resolveAlert(@PathVariable Long id) {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(healthSafetyService.resolveAlert(id, phone));
    }
}
