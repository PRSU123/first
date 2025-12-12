package com.villageconnect.service;

import com.villageconnect.dto.response.GrievanceResponse;
import com.villageconnect.entity.Grievance;
import com.villageconnect.entity.GrievanceCategory;
import com.villageconnect.entity.GrievanceStatus;
import com.villageconnect.entity.User;
import com.villageconnect.entity.Village;
import com.villageconnect.repository.GrievanceRepository;
import com.villageconnect.repository.UserRepository;
import com.villageconnect.storage.MinioService;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class GrievanceService {

    private final GrievanceRepository grievanceRepository;
    private final UserRepository userRepository;
    private final MinioService minioService;
    private final SimpMessagingTemplate messagingTemplate;

    public GrievanceService(GrievanceRepository grievanceRepository, UserRepository userRepository,
                            MinioService minioService, SimpMessagingTemplate messagingTemplate) {
        this.grievanceRepository = grievanceRepository;
        this.userRepository = userRepository;
        this.minioService = minioService;
        this.messagingTemplate = messagingTemplate;
    }

    public GrievanceResponse createGrievance(String phone, String title, String description,
                                             GrievanceCategory category, MultipartFile photo) throws IOException {
        User user = userRepository.findByPhone(phone)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Village village = user.getVillage();
        if (village == null) {
            throw new RuntimeException("User must be associated with a village to file a grievance");
        }

        String photoUrl = null;
        if (photo != null && !photo.isEmpty()) {
            // "grievance-photos" bucket was created by BucketInitializer
            photoUrl = minioService.uploadFile("grievance-photos", photo);
        }

        Grievance grievance = new Grievance();
        grievance.setTitle(title);
        grievance.setDescription(description);
        grievance.setCategory(category);
        grievance.setUser(user);
        grievance.setVillage(village);
        grievance.setPhotoUrl(photoUrl);

        Grievance savedGrievance = grievanceRepository.save(grievance);
        GrievanceResponse response = mapToResponse(savedGrievance);

        // Broadcast the new grievance via WebSocket for real-time updates
        messagingTemplate.convertAndSend("/topic/grievances/user/" + savedGrievance.getUser().getPhone(), response);
        messagingTemplate.convertAndSend("/topic/grievances/village/" + savedGrievance.getVillage().getId(), response);

        return response;
    }

    public List<GrievanceResponse> getGrievancesForUser(String phone) {
        User user = userRepository.findByPhone(phone)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return grievanceRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<GrievanceResponse> getGrievancesForVillage(Long villageId) {
        return grievanceRepository.findByVillageIdOrderByCreatedAtDesc(villageId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public GrievanceResponse updateStatus(Long grievanceId, GrievanceStatus newStatus) {
        Grievance grievance = grievanceRepository.findById(grievanceId)
                .orElseThrow(() -> new RuntimeException("Grievance not found"));

        GrievanceStatus currentStatus = grievance.getStatus();

        // Strict State Machine Rules for Admin
        if (newStatus == GrievanceStatus.REOPENED) {
            throw new RuntimeException("Admin cannot reopen a grievance. Only the creator can reopen it.");
        }

        boolean isValidTransition = false;
        switch (currentStatus) {
            case PENDING:
                if (newStatus == GrievanceStatus.IN_PROGRESS || newStatus == GrievanceStatus.RESOLVED) isValidTransition = true;
                break;
            case IN_PROGRESS:
                if (newStatus == GrievanceStatus.RESOLVED) isValidTransition = true;
                break;
            case REOPENED:
                if (newStatus == GrievanceStatus.IN_PROGRESS || newStatus == GrievanceStatus.RESOLVED) isValidTransition = true;
                break;
            case RESOLVED:
                throw new RuntimeException("Cannot update a resolved grievance. It must be reopened by the user first.");
        }

        if (!isValidTransition) {
            throw new RuntimeException("Invalid state transition from " + currentStatus + " to " + newStatus);
        }

        grievance.setStatus(newStatus);
        Grievance updatedGrievance = grievanceRepository.save(grievance);

        GrievanceResponse response = mapToResponse(updatedGrievance);

        // Broadcast the update via WebSocket
        messagingTemplate.convertAndSend("/topic/grievances/user/" + updatedGrievance.getUser().getPhone(), response);
        messagingTemplate.convertAndSend("/topic/grievances/village/" + updatedGrievance.getVillage().getId(), response);

        return response;
    }

    public GrievanceResponse reopenGrievance(Long grievanceId, String userPhone) {
        Grievance grievance = grievanceRepository.findById(grievanceId)
                .orElseThrow(() -> new RuntimeException("Grievance not found"));

        // Only the creator can reopen
        if (!grievance.getUser().getPhone().equals(userPhone)) {
            throw new RuntimeException("You can only reopen your own grievance");
        }

        // Can only reopen if it was marked as RESOLVED
        if (grievance.getStatus() != GrievanceStatus.RESOLVED) {
            throw new RuntimeException("Only RESOLVED grievances can be reopened");
        }

        grievance.setStatus(GrievanceStatus.REOPENED);
        Grievance updatedGrievance = grievanceRepository.save(grievance);

        GrievanceResponse response = mapToResponse(updatedGrievance);

        // Broadcast
        messagingTemplate.convertAndSend("/topic/grievances/user/" + updatedGrievance.getUser().getPhone(), response);
        messagingTemplate.convertAndSend("/topic/grievances/village/" + updatedGrievance.getVillage().getId(), response);

        return response;
    }

    private GrievanceResponse mapToResponse(Grievance grievance) {
        return GrievanceResponse.builder()
                .id(grievance.getId())
                .title(grievance.getTitle())
                .description(grievance.getDescription())
                .category(grievance.getCategory())
                .status(grievance.getStatus())
                .photoUrl(grievance.getPhotoUrl())
                .escalated(grievance.isEscalated())
                .createdAt(grievance.getCreatedAt())
                .updatedAt(grievance.getUpdatedAt())
                .userId(grievance.getUser().getId())
                .userName(grievance.getUser().getName())
                .userPhone(grievance.getUser().getPhone())
                .villageId(grievance.getVillage().getId())
                .villageName(grievance.getVillage().getName())
                .build();
    }
}
