package com.villageconnect.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class EquipmentBookingResponse {
    private Long bookingId;
    private Long equipmentId;
    private String equipmentName;
    private String equipmentPhotoUrl;
    private int rentalHours;
    private int rentalMinutes;
    private BigDecimal totalCost;
    private LocalDateTime bookedAt;
    private String status;
    private LocalDateTime availableAgainAt;
    
    // Renter details
    private String renterName;
    private String renterPhone;

    // Owner details
    private String ownerName;
    private String ownerPhone;
}
