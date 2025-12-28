package com.villageconnect.controller;

import com.villageconnect.dto.response.AnnouncementResponse;
import com.villageconnect.entity.AnnouncementPriority;
import com.villageconnect.service.AnnouncementService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/announcements")
public class AnnouncementController {

    private final AnnouncementService announcementService;

    public AnnouncementController(AnnouncementService announcementService) {
        this.announcementService = announcementService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('PANCHAYAT_ADMIN', 'AUDITOR')")
    public ResponseEntity<AnnouncementResponse> create(@RequestBody Map<String, String> body) {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        String title = body.get("title");
        String message = body.get("message");
        String priority = body.getOrDefault("priority", "NORMAL");

        return ResponseEntity.ok(announcementService.createAnnouncement(
                phone, title, message, AnnouncementPriority.valueOf(priority)));
    }

    @GetMapping("/village/{villageId}")
    public ResponseEntity<List<AnnouncementResponse>> getVillageAnnouncements(@PathVariable Long villageId) {
        return ResponseEntity.ok(announcementService.getVillageAnnouncements(villageId));
    }
}
