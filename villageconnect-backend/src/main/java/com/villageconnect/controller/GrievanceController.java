package com.villageconnect.controller;

import com.villageconnect.dto.request.GrievanceStatusUpdateRequest;
import com.villageconnect.dto.response.GrievanceResponse;
import com.villageconnect.entity.GrievanceCategory;
import com.villageconnect.service.GrievanceService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/grievances")
public class GrievanceController {

    private final GrievanceService grievanceService;

    public GrievanceController(GrievanceService grievanceService) {
        this.grievanceService = grievanceService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<GrievanceResponse> createGrievance(
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("category") GrievanceCategory category,
            @RequestParam(value = "photo", required = false) MultipartFile photo
    ) throws IOException {
        try {
            String phone = SecurityContextHolder.getContext().getAuthentication().getName();
            return ResponseEntity.ok(grievanceService.createGrievance(phone, title, description, category, photo));
        } catch (Exception e) {
            System.err.println("GRIEVANCE CREATE ERROR: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<List<GrievanceResponse>> getMyGrievances() {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(grievanceService.getGrievancesForUser(phone));
    }

    @GetMapping("/village/{villageId}")
    @PreAuthorize("hasAnyRole('PANCHAYAT_ADMIN', 'AUDITOR')")
    public ResponseEntity<List<GrievanceResponse>> getVillageGrievances(@PathVariable Long villageId) {
        return ResponseEntity.ok(grievanceService.getGrievancesForVillage(villageId));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('PANCHAYAT_ADMIN')")
    public ResponseEntity<GrievanceResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody GrievanceStatusUpdateRequest request
    ) {
        return ResponseEntity.ok(grievanceService.updateStatus(id, request.getStatus()));
    }

    @PutMapping("/{id}/reopen")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<GrievanceResponse> reopenGrievance(@PathVariable Long id) {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(grievanceService.reopenGrievance(id, phone));
    }
}
