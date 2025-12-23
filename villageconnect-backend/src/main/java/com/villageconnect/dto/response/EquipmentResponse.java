package com.villageconnect.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class EquipmentResponse {
    private Long id;
    private String name;
    private String description;
    private BigDecimal pricePerHour;
    private boolean available;
    private String photoUrl;
    
    // Owner Details
    private String ownerName;
    private String ownerPhone;
    private String villageName;
}
