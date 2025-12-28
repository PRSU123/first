package com.villageconnect.dto.response;

import com.villageconnect.entity.AnnouncementPriority;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AnnouncementResponse {
    private Long id;
    private String title;
    private String message;
    private AnnouncementPriority priority;
    private String createdByName;
    private String createdByRole;
    private LocalDateTime createdAt;
    private Long villageId;
}
