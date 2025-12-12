package com.villageconnect.dto.request;

import com.villageconnect.entity.GrievanceStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class GrievanceStatusUpdateRequest {
    @NotNull(message = "Status cannot be null")
    private GrievanceStatus status;
}
