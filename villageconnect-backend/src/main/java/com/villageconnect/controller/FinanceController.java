package com.villageconnect.controller;

import com.villageconnect.dto.response.BudgetResponse;
import com.villageconnect.dto.response.ProjectResponse;
import com.villageconnect.entity.ProjectStatus;
import com.villageconnect.service.FinanceService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/finance")
public class FinanceController {

    private final FinanceService financeService;

    public FinanceController(FinanceService financeService) {
        this.financeService = financeService;
    }

    @PostMapping("/budget")
    @PreAuthorize("hasRole('PANCHAYAT_ADMIN')")
    public ResponseEntity<BudgetResponse> allocateBudget(
            @RequestParam String fiscalYear,
            @RequestParam BigDecimal totalAmount
    ) {
        String adminPhone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(financeService.allocateBudget(adminPhone, fiscalYear, totalAmount));
    }

    @GetMapping("/budget/village/{villageId}")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN', 'AUDITOR')")
    public ResponseEntity<BudgetResponse> getVillageBudget(
            @PathVariable Long villageId,
            @RequestParam String fiscalYear
    ) {
        return ResponseEntity.ok(financeService.getVillageBudget(villageId, fiscalYear));
    }

    @PostMapping(value = "/projects", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('PANCHAYAT_ADMIN')")
    public ResponseEntity<ProjectResponse> createProject(
            @RequestParam String fiscalYear,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam BigDecimal allocatedAmount,
            @RequestParam(value = "document", required = false) MultipartFile document
    ) throws IOException {
        String adminPhone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(financeService.createProject(adminPhone, fiscalYear, title, description, allocatedAmount, document));
    }

    @GetMapping("/projects/village/{villageId}")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN', 'AUDITOR')")
    public ResponseEntity<List<ProjectResponse>> getVillageProjects(@PathVariable Long villageId) {
        return ResponseEntity.ok(financeService.getVillageProjects(villageId));
    }

    @PutMapping("/projects/{projectId}/status")
    @PreAuthorize("hasRole('PANCHAYAT_ADMIN')")
    public ResponseEntity<ProjectResponse> updateProjectStatus(
            @PathVariable Long projectId,
            @RequestParam(required = false) ProjectStatus status,
            @RequestParam(required = false) BigDecimal spentAmount
    ) {
        return ResponseEntity.ok(financeService.updateProjectStatus(projectId, status, spentAmount));
    }
}
