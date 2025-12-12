package com.villageconnect.repository;

import com.villageconnect.entity.Grievance;
import com.villageconnect.entity.GrievanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface GrievanceRepository extends JpaRepository<Grievance, Long> {
    List<Grievance> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Grievance> findByVillageIdOrderByCreatedAtDesc(Long villageId);
    List<Grievance> findByStatusAndCreatedAtBefore(GrievanceStatus status, LocalDateTime dateTime);
}
