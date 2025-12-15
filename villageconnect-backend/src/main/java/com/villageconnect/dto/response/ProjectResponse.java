package com.villageconnect.dto.response;

import com.villageconnect.entity.ProjectStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class ProjectResponse {
    private Long id;
    private String title;
    private String description;
    private ProjectStatus status;
    private BigDecimal allocatedBudget;
    private BigDecimal spentAmount;
    private Long villageId;
    private Long budgetId;
    private String fiscalYear;
    private String documentUrl;
}
