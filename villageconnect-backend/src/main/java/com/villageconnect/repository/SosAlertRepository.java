package com.villageconnect.repository;

import com.villageconnect.entity.SosAlert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SosAlertRepository extends JpaRepository<SosAlert, Long> {
    List<SosAlert> findBySenderVillageIdOrderBySentAtDesc(Long villageId);
    List<SosAlert> findBySenderVillageIdAndResolvedFalseOrderBySentAtDesc(Long villageId);
}
