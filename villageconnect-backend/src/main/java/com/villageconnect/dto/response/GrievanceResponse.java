package com.villageconnect.dto.response;

import com.villageconnect.entity.GrievanceCategory;
import com.villageconnect.entity.GrievanceStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class GrievanceResponse {
    private Long id;
    private String title;
    private String description;
    private GrievanceCategory category;
    private GrievanceStatus status;
    private String photoUrl;
    private boolean escalated;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // User details (minimal)
    private Long userId;
    private String userName;
    private String userPhone;
    
    // Village details
    private Long villageId;
    private String villageName;
}
