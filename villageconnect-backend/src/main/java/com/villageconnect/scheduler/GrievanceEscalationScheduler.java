package com.villageconnect.scheduler;

import com.villageconnect.entity.Grievance;
import com.villageconnect.entity.GrievanceStatus;
import com.villageconnect.repository.GrievanceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

import java.time.LocalDateTime;
import java.util.List;

@Configuration
@EnableScheduling
public class GrievanceEscalationScheduler {

    private static final Logger logger = LoggerFactory.getLogger(GrievanceEscalationScheduler.class);
    private final GrievanceRepository grievanceRepository;

    public GrievanceEscalationScheduler(GrievanceRepository grievanceRepository) {
        this.grievanceRepository = grievanceRepository;
    }

    // Runs every 6 hours: cron = "0 0 */6 * * *"
    // For testing/demonstration, you could change this to every minute: "0 * * * * *"
    @Scheduled(cron = "0 0 */6 * * *")
    public void escalatePendingGrievances() {
        logger.info("Running grievance escalation scheduler...");

        // Define "older than X days" (e.g., 7 days)
        LocalDateTime thresholdDate = LocalDateTime.now().minusDays(7);

        // Find all grievances that are still PENDING and were created before the threshold date
        List<Grievance> pendingGrievances = grievanceRepository
                .findByStatusAndCreatedAtBefore(GrievanceStatus.PENDING, thresholdDate);

        if (!pendingGrievances.isEmpty()) {
            for (Grievance grievance : pendingGrievances) {
                if (!grievance.isEscalated()) {
                    grievance.setEscalated(true);
                    logger.info("Escalated Grievance ID: {} (Created at: {})", grievance.getId(), grievance.getCreatedAt());
                }
            }
            grievanceRepository.saveAll(pendingGrievances);
            logger.info("Escalated {} grievances.", pendingGrievances.size());
        } else {
            logger.info("No grievances needed escalation.");
        }
    }
}
