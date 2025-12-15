package com.villageconnect.service;

import com.villageconnect.dto.response.BudgetResponse;
import com.villageconnect.dto.response.ProjectResponse;
import com.villageconnect.entity.Budget;
import com.villageconnect.entity.Project;
import com.villageconnect.entity.ProjectStatus;
import com.villageconnect.entity.User;
import com.villageconnect.entity.Village;
import com.villageconnect.repository.BudgetRepository;
import com.villageconnect.repository.ProjectRepository;
import com.villageconnect.repository.UserRepository;
import com.villageconnect.storage.MinioService;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class FinanceService {

    private final BudgetRepository budgetRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final MinioService minioService;
    private final SimpMessagingTemplate messagingTemplate;

    public FinanceService(BudgetRepository budgetRepository, ProjectRepository projectRepository,
                          UserRepository userRepository, MinioService minioService,
                          SimpMessagingTemplate messagingTemplate) {
        this.budgetRepository = budgetRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.minioService = minioService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public BudgetResponse allocateBudget(String adminPhone, String fiscalYear, BigDecimal totalAmount) {
        User admin = userRepository.findByPhone(adminPhone).orElseThrow();
        Village village = admin.getVillage();

        // Check if budget already exists for this fiscal year
        Budget budget = budgetRepository.findByVillageIdAndFiscalYear(village.getId(), fiscalYear)
                .orElse(new Budget());

        budget.setVillage(village);
        budget.setFiscalYear(fiscalYear);
        
        // If adding to existing budget
        if (budget.getTotalAmount() == null) {
            budget.setTotalAmount(totalAmount);
        } else {
            budget.setTotalAmount(budget.getTotalAmount().add(totalAmount));
        }

        Budget savedBudget = budgetRepository.save(budget);
        BudgetResponse response = mapToBudgetResponse(savedBudget);
        messagingTemplate.convertAndSend("/topic/finance/village/" + village.getId(), response);
        return response;
    }

    public BudgetResponse getVillageBudget(Long villageId, String fiscalYear) {
        Budget budget = budgetRepository.findByVillageIdAndFiscalYear(villageId, fiscalYear)
                .orElseThrow(() -> new RuntimeException("Budget not found for this fiscal year"));
        return mapToBudgetResponse(budget);
    }

    @Transactional
    public ProjectResponse createProject(String adminPhone, String fiscalYear, String title, 
                                         String description, BigDecimal allocatedAmount, MultipartFile document) throws IOException {
        try {
            User admin = userRepository.findByPhone(adminPhone).orElseThrow();
            Village village = admin.getVillage();

            Budget budget = budgetRepository.findByVillageIdAndFiscalYear(village.getId(), fiscalYear)
                    .orElseThrow(() -> new RuntimeException("Budget for fiscal year " + fiscalYear + " must be created first"));

            // Check if enough funds are available
            BigDecimal remainingBudget = budget.getTotalAmount().subtract(budget.getAllocatedAmount());
            if (remainingBudget.compareTo(allocatedAmount) < 0) {
                throw new RuntimeException("Insufficient budget. Remaining: " + remainingBudget);
            }

            // Upload PDF Document if provided
            String documentUrl = null;
            if (document != null && !document.isEmpty()) {
                documentUrl = minioService.uploadFile("project-docs", document);
            }

            Project project = new Project();
            project.setVillage(village);
            project.setBudget(budget);
            project.setTitle(title);
            project.setDescription(description);
            project.setAllocatedBudget(allocatedAmount);
            project.setDocumentUrl(documentUrl);

            Project savedProject = projectRepository.save(project);

            // Update Budget Allocation
            budget.setAllocatedAmount(budget.getAllocatedAmount().add(allocatedAmount));
            budgetRepository.save(budget);

            ProjectResponse response = mapToProjectResponse(savedProject);
            messagingTemplate.convertAndSend("/topic/finance/village/" + village.getId(), response);
            return response;
        } catch (Exception e) {
            System.err.println("PROJECT CREATE ERROR: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    public List<ProjectResponse> getVillageProjects(Long villageId) {
        return projectRepository.findByVillageIdOrderByCreatedAtDesc(villageId)
                .stream()
                .map(this::mapToProjectResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public ProjectResponse updateProjectStatus(Long projectId, ProjectStatus newStatus, BigDecimal spentAmount) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found"));

        if (spentAmount != null) {
            // Validate spent amount doesn't exceed allocated
            if (spentAmount.compareTo(project.getAllocatedBudget()) > 0) {
                throw new RuntimeException("Spent amount cannot exceed allocated budget");
            }
            
            // Calculate difference to update the main Budget spent amount
            BigDecimal currentSpent = project.getSpentAmount() != null ? project.getSpentAmount() : BigDecimal.ZERO;
            BigDecimal difference = spentAmount.subtract(currentSpent);
            
            project.setSpentAmount(spentAmount);
            
            Budget budget = project.getBudget();
            BigDecimal budgetCurrentSpent = budget.getSpentAmount() != null ? budget.getSpentAmount() : BigDecimal.ZERO;
            budget.setSpentAmount(budgetCurrentSpent.add(difference));
            budgetRepository.save(budget);
        }

        if (newStatus != null) {
            project.setStatus(newStatus);
        }

        Project savedProject = projectRepository.save(project);
        ProjectResponse response = mapToProjectResponse(savedProject);
        messagingTemplate.convertAndSend("/topic/finance/village/" + savedProject.getVillage().getId(), response);
        return response;
    }

    private BudgetResponse mapToBudgetResponse(Budget budget) {
        BigDecimal remaining = budget.getTotalAmount().subtract(budget.getAllocatedAmount());
        return BudgetResponse.builder()
                .id(budget.getId())
                .villageId(budget.getVillage().getId())
                .fiscalYear(budget.getFiscalYear())
                .totalAmount(budget.getTotalAmount())
                .allocatedAmount(budget.getAllocatedAmount())
                .spentAmount(budget.getSpentAmount())
                .remainingAmount(remaining)
                .build();
    }

    private ProjectResponse mapToProjectResponse(Project project) {
        return ProjectResponse.builder()
                .id(project.getId())
                .title(project.getTitle())
                .description(project.getDescription())
                .status(project.getStatus())
                .allocatedBudget(project.getAllocatedBudget())
                .spentAmount(project.getSpentAmount())
                .villageId(project.getVillage().getId())
                .budgetId(project.getBudget().getId())
                .fiscalYear(project.getBudget().getFiscalYear())
                .documentUrl(project.getDocumentUrl())
                .build();
    }
}
