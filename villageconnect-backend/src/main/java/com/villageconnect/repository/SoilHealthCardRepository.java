package com.villageconnect.repository;

import com.villageconnect.entity.Equipment;
import com.villageconnect.entity.SoilHealthCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SoilHealthCardRepository extends JpaRepository<SoilHealthCard, Long> {
    List<SoilHealthCard> findByUserIdOrderByUploadedAtDesc(Long userId);
}
