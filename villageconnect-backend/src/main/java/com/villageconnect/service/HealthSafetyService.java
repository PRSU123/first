package com.villageconnect.service;

import com.villageconnect.entity.NotificationType;
import com.villageconnect.entity.SosAlert;
import com.villageconnect.entity.User;
import com.villageconnect.repository.SosAlertRepository;
import com.villageconnect.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class HealthSafetyService {

    private final SosAlertRepository sosAlertRepository;
    private final UserRepository userRepository;
    private final SmsService smsService;
    private final SimpMessagingTemplate messagingTemplate;
    private final NotificationService notificationService;

    public HealthSafetyService(SosAlertRepository sosAlertRepository, UserRepository userRepository,
                               SmsService smsService, SimpMessagingTemplate messagingTemplate,
                               NotificationService notificationService) {
        this.sosAlertRepository = sosAlertRepository;
        this.userRepository = userRepository;
        this.smsService = smsService;
        this.messagingTemplate = messagingTemplate;
        this.notificationService = notificationService;
    }

    public void triggerSos(String senderPhone, String emergencyType, String location, String description) {
        User sender = userRepository.findByPhone(senderPhone).orElseThrow();

        // 1. Save Alert to Database
        SosAlert alert = new SosAlert();
        alert.setSender(sender);
        alert.setEmergencyType(emergencyType);
        alert.setLocation(location);
        alert.setDescription(description);
        SosAlert saved = sosAlertRepository.save(alert);

        // 2. Real-Time WebSocket Notification
        String villageTopic = "/topic/village-" + sender.getVillage().getId();
        String sosMessage = String.format("SOS ALERT [%s]! Sent by %s at %s. Details: %s",
                emergencyType, sender.getName(), location, description);
        messagingTemplate.convertAndSend(villageTopic, "URGENT: " + sosMessage);

        // 3. Send persistent notifications to all village users
        notificationService.sendToVillage(
                sender.getVillage().getId(),
                "🚨 SOS: " + emergencyType,
                String.format("Emergency by %s at %s. %s", sender.getName(), location,
                        description != null ? description : ""),
                NotificationType.SOS,
                saved.getId()
        );

        // 4. SMS Broadcast
        List<User> villageUsers = userRepository.findByVillageId(sender.getVillage().getId());
        List<String> phoneNumbers = villageUsers.stream()
                .map(User::getPhone)
                .collect(Collectors.toList());

        if (!phoneNumbers.isEmpty()) {
            smsService.sendSms(phoneNumbers, sosMessage);
        }
    }

    public List<SosAlert> getVillageEmergencies(Long villageId) {
        return sosAlertRepository.findBySenderVillageIdOrderBySentAtDesc(villageId);
    }

    public List<SosAlert> getActiveEmergencies(Long villageId) {
        return sosAlertRepository.findBySenderVillageIdAndResolvedFalseOrderBySentAtDesc(villageId);
    }

    @Transactional
    public SosAlert resolveAlert(Long alertId, String adminPhone) {
        SosAlert alert = sosAlertRepository.findById(alertId)
                .orElseThrow(() -> new RuntimeException("SOS Alert not found"));
        User admin = userRepository.findByPhone(adminPhone)
                .orElseThrow(() -> new RuntimeException("User not found"));

        alert.setResolved(true);
        alert.setResolvedAt(LocalDateTime.now());
        alert.setResolvedBy(admin);

        SosAlert saved = sosAlertRepository.save(alert);

        // Notify village
        messagingTemplate.convertAndSend(
                "/topic/village-" + alert.getSender().getVillage().getId(),
                "SOS RESOLVED: " + alert.getEmergencyType() + " alert has been resolved by " + admin.getName());

        return saved;
    }
}
