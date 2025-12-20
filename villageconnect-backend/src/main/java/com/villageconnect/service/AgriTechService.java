package com.villageconnect.service;

import com.villageconnect.dto.response.EquipmentBookingResponse;
import com.villageconnect.dto.response.EquipmentResponse;
import com.villageconnect.entity.*;
import com.villageconnect.repository.EquipmentBookingRepository;
import com.villageconnect.repository.EquipmentRepository;
import com.villageconnect.repository.SoilHealthCardRepository;
import com.villageconnect.repository.UserRepository;
import com.villageconnect.storage.MinioService;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AgriTechService {

    private final SoilHealthCardRepository soilRepo;
    private final EquipmentRepository equipmentRepo;
    private final EquipmentBookingRepository bookingRepo;
    private final UserRepository userRepository;
    private final MinioService minioService;
    private final SimpMessagingTemplate messagingTemplate;
    private final NotificationService notificationService;

    public AgriTechService(SoilHealthCardRepository soilRepo, EquipmentRepository equipmentRepo,
                           EquipmentBookingRepository bookingRepo, UserRepository userRepository,
                           MinioService minioService, SimpMessagingTemplate messagingTemplate,
                           NotificationService notificationService) {
        this.soilRepo = soilRepo;
        this.equipmentRepo = equipmentRepo;
        this.bookingRepo = bookingRepo;
        this.userRepository = userRepository;
        this.minioService = minioService;
        this.messagingTemplate = messagingTemplate;
        this.notificationService = notificationService;
    }

    // ==================== Soil Health Cards ====================

    public SoilHealthCard uploadSoilHealthCard(String userPhone, MultipartFile file) throws IOException {
        User user = userRepository.findByPhone(userPhone).orElseThrow();
        String url = minioService.uploadFile("soil-cards", file);
        SoilHealthCard card = new SoilHealthCard();
        card.setUser(user);
        card.setDocumentUrl(url);
        return soilRepo.save(card);
    }

    public List<SoilHealthCard> getMySoilCards(String userPhone) {
        User user = userRepository.findByPhone(userPhone).orElseThrow();
        return soilRepo.findByUserIdOrderByUploadedAtDesc(user.getId());
    }

    // ==================== Equipment CRUD ====================

    public EquipmentResponse addEquipment(String ownerPhone, String name, String description,
                                           BigDecimal price, MultipartFile photo) throws IOException {
        User owner = userRepository.findByPhone(ownerPhone).orElseThrow();

        String photoUrl = null;
        if (photo != null && !photo.isEmpty()) {
            photoUrl = minioService.uploadFile("equipment-photos", photo);
        }

        Equipment equipment = new Equipment();
        equipment.setOwner(owner);
        equipment.setVillage(owner.getVillage());
        equipment.setName(name);
        equipment.setDescription(description);
        equipment.setPricePerHour(price);
        equipment.setPhotoUrl(photoUrl);

        Equipment saved = equipmentRepo.save(equipment);
        EquipmentResponse response = mapToEquipmentResponse(saved);

        // Broadcast to village for real-time update
        messagingTemplate.convertAndSend(
                "/topic/equipment/village/" + saved.getVillage().getId(), response);

        return response;
    }

    public List<EquipmentResponse> getAvailableEquipmentsInVillage(Long villageId) {
        return equipmentRepo.findByVillageIdAndAvailableTrue(villageId)
                .stream()
                .map(this::mapToEquipmentResponse)
                .collect(Collectors.toList());
    }

    public List<EquipmentResponse> getAllEquipmentsInVillage(Long villageId) {
        return equipmentRepo.findByVillageId(villageId)
                .stream()
                .map(this::mapToEquipmentResponse)
                .collect(Collectors.toList());
    }

    public EquipmentResponse toggleEquipmentAvailability(Long equipmentId, String ownerPhone) {
        Equipment eq = equipmentRepo.findById(equipmentId).orElseThrow();
        if (!eq.getOwner().getPhone().equals(ownerPhone)) {
            throw new RuntimeException("Only owner can change availability");
        }
        eq.setAvailable(!eq.isAvailable());
        Equipment saved = equipmentRepo.save(eq);
        EquipmentResponse response = mapToEquipmentResponse(saved);

        // Broadcast update
        messagingTemplate.convertAndSend(
                "/topic/equipment/village/" + saved.getVillage().getId(), response);

        return response;
    }

    // ==================== Equipment Booking ====================

    @Transactional
    public EquipmentBookingResponse bookEquipment(Long equipmentId, String renterPhone, int hours, int minutes) {
        User renter = userRepository.findByPhone(renterPhone).orElseThrow();
        Equipment equipment = equipmentRepo.findById(equipmentId).orElseThrow();

        if (!equipment.isAvailable()) {
            throw new RuntimeException("Equipment is currently not available for booking.");
        }
        if (equipment.getOwner().getId().equals(renter.getId())) {
            throw new RuntimeException("You cannot book your own equipment.");
        }

        // Calculate total cost
        BigDecimal hourlyCost = equipment.getPricePerHour().multiply(new BigDecimal(hours));
        BigDecimal minCost = equipment.getPricePerHour().multiply(new BigDecimal(minutes))
                .divide(new BigDecimal(60), 2, java.math.RoundingMode.HALF_UP);
        BigDecimal totalCost = hourlyCost.add(minCost);

        // Calculate when equipment becomes available again (rental time + 30 min buffer)
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime availableAgainAt = now.plusHours(hours).plusMinutes(minutes + 30);

        // Create Booking
        EquipmentBooking booking = new EquipmentBooking();
        booking.setEquipment(equipment);
        booking.setRenter(renter);
        booking.setRentalHours(hours);
        booking.setRentalMinutes(minutes);
        booking.setTotalCost(totalCost);
        booking.setStatus(EquipmentBookingStatus.ACTIVE);
        booking.setAvailableAgainAt(availableAgainAt);
        EquipmentBooking savedBooking = bookingRepo.save(booking);

        // Mark equipment as unavailable
        equipment.setAvailable(false);
        equipmentRepo.save(equipment);

        EquipmentBookingResponse response = mapToBookingResponse(savedBooking);

        // Send persistent notification to owner
        notificationService.sendNotification(
                equipment.getOwner().getId(),
                "Equipment Booked!",
                String.format("Your %s has been booked by %s for %dh %dm. Rent: ₹%s. Contact: %s",
                        equipment.getName(), renter.getName(), hours, minutes,
                        totalCost.toString(), renter.getPhone()),
                NotificationType.BOOKING,
                savedBooking.getId()
        );

        // Send persistent notification to renter
        notificationService.sendNotification(
                renter.getId(),
                "Booking Confirmed!",
                String.format("You booked %s for %dh %dm. Total: ₹%s. Owner: %s (%s)",
                        equipment.getName(), hours, minutes, totalCost.toString(),
                        equipment.getOwner().getName(), equipment.getOwner().getPhone()),
                NotificationType.BOOKING,
                savedBooking.getId()
        );

        // Broadcast equipment list update to village
        messagingTemplate.convertAndSend(
                "/topic/equipment/village/" + equipment.getVillage().getId(),
                mapToEquipmentResponse(equipment));

        return response;
    }

    // ==================== Booking History ====================

    public List<EquipmentBookingResponse> getMyBookings(String phone) {
        User user = userRepository.findByPhone(phone).orElseThrow();
        return bookingRepo.findByRenterIdOrderByBookedAtDesc(user.getId())
                .stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());
    }

    public List<EquipmentBookingResponse> getOwnerBookingLog(String phone) {
        User user = userRepository.findByPhone(phone).orElseThrow();
        return bookingRepo.findByEquipmentOwnerIdOrderByBookedAtDesc(user.getId())
                .stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());
    }

    // ==================== Auto-Release Scheduler ====================

    @Scheduled(fixedRate = 60000) // Runs every 1 minute
    @Transactional
    public void checkAndReleaseExpiredBookings() {
        LocalDateTime now = LocalDateTime.now();
        List<EquipmentBooking> expired = bookingRepo
                .findByStatusAndAvailableAgainAtBefore(EquipmentBookingStatus.ACTIVE, now);

        for (EquipmentBooking booking : expired) {
            booking.setStatus(EquipmentBookingStatus.COMPLETED);
            bookingRepo.save(booking);

            Equipment equipment = booking.getEquipment();
            equipment.setAvailable(true);
            equipmentRepo.save(equipment);

            // Notify owner that equipment is available again
            notificationService.sendNotification(
                    equipment.getOwner().getId(),
                    "Equipment Available Again",
                    String.format("Your %s is now available for new bookings.", equipment.getName()),
                    NotificationType.EQUIPMENT,
                    equipment.getId()
            );

            // Notify renter that rental period is over
            notificationService.sendNotification(
                    booking.getRenter().getId(),
                    "Rental Period Completed",
                    String.format("Your rental of %s has ended. Thank you!", equipment.getName()),
                    NotificationType.BOOKING,
                    booking.getId()
            );

            // Broadcast equipment availability update
            messagingTemplate.convertAndSend(
                    "/topic/equipment/village/" + equipment.getVillage().getId(),
                    mapToEquipmentResponse(equipment));

            System.out.println("AUTO-RELEASE: Equipment '" + equipment.getName() + "' is now available again.");
        }
    }

    // ==================== Mappers ====================

    private EquipmentResponse mapToEquipmentResponse(Equipment equipment) {
        return EquipmentResponse.builder()
                .id(equipment.getId())
                .name(equipment.getName())
                .description(equipment.getDescription())
                .pricePerHour(equipment.getPricePerHour())
                .available(equipment.isAvailable())
                .photoUrl(equipment.getPhotoUrl())
                .ownerName(equipment.getOwner().getName())
                .ownerPhone(equipment.getOwner().getPhone())
                .villageName(equipment.getVillage().getName())
                .build();
    }

    private EquipmentBookingResponse mapToBookingResponse(EquipmentBooking booking) {
        return EquipmentBookingResponse.builder()
                .bookingId(booking.getId())
                .equipmentId(booking.getEquipment().getId())
                .equipmentName(booking.getEquipment().getName())
                .equipmentPhotoUrl(booking.getEquipment().getPhotoUrl())
                .rentalHours(booking.getRentalHours())
                .rentalMinutes(booking.getRentalMinutes())
                .totalCost(booking.getTotalCost())
                .bookedAt(booking.getBookedAt())
                .status(booking.getStatus() != null ? booking.getStatus().name() : "ACTIVE")
                .availableAgainAt(booking.getAvailableAgainAt())
                .renterName(booking.getRenter().getName())
                .renterPhone(booking.getRenter().getPhone())
                .ownerName(booking.getEquipment().getOwner().getName())
                .ownerPhone(booking.getEquipment().getOwner().getPhone())
                .build();
    }
}
