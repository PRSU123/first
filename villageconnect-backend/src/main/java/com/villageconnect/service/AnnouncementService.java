package com.villageconnect.service;

import com.villageconnect.dto.response.AnnouncementResponse;
import com.villageconnect.entity.*;
import com.villageconnect.repository.AnnouncementRepository;
import com.villageconnect.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AnnouncementService {

    private final AnnouncementRepository announcementRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    public AnnouncementService(AnnouncementRepository announcementRepository,
                                UserRepository userRepository,
                                NotificationService notificationService,
                                SimpMessagingTemplate messagingTemplate) {
        this.announcementRepository = announcementRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.messagingTemplate = messagingTemplate;
    }

    public AnnouncementResponse createAnnouncement(String phone, String title, String message,
                                                     AnnouncementPriority priority) {
        User creator = userRepository.findByPhone(phone)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Village village = creator.getVillage();
        if (village == null) {
            throw new RuntimeException("User must be associated with a village");
        }

        Announcement announcement = new Announcement();
        announcement.setVillage(village);
        announcement.setCreatedBy(creator);
        announcement.setTitle(title);
        announcement.setMessage(message);
        announcement.setPriority(priority);

        Announcement saved = announcementRepository.save(announcement);
        AnnouncementResponse response = mapToResponse(saved);

        // Broadcast via WebSocket for real-time
        messagingTemplate.convertAndSend(
                "/topic/announcements/village/" + village.getId(), response);

        // Send persistent notification to all village users
        notificationService.sendToVillage(
                village.getId(),
                "📢 " + title,
                message,
                NotificationType.ANNOUNCEMENT,
                saved.getId()
        );

        return response;
    }

    public List<AnnouncementResponse> getVillageAnnouncements(Long villageId) {
        return announcementRepository.findByVillageIdOrderByCreatedAtDesc(villageId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private AnnouncementResponse mapToResponse(Announcement a) {
        return AnnouncementResponse.builder()
                .id(a.getId())
                .title(a.getTitle())
                .message(a.getMessage())
                .priority(a.getPriority())
                .createdByName(a.getCreatedBy().getName())
                .createdByRole(a.getCreatedBy().getRole().name())
                .createdAt(a.getCreatedAt())
                .villageId(a.getVillage().getId())
                .build();
    }
}
