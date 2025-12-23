package com.villageconnect.repository;

import com.villageconnect.entity.EquipmentBooking;
import com.villageconnect.entity.EquipmentBookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface EquipmentBookingRepository extends JpaRepository<EquipmentBooking, Long> {
    List<EquipmentBooking> findByEquipmentOwnerIdOrderByBookedAtDesc(Long ownerId);
    List<EquipmentBooking> findByRenterIdOrderByBookedAtDesc(Long renterId);
    List<EquipmentBooking> findByStatusAndAvailableAgainAtBefore(EquipmentBookingStatus status, LocalDateTime now);
}
