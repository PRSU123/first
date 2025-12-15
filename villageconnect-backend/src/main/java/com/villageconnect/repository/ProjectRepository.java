package com.villageconnect.repository;

import com.villageconnect.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByVillageIdOrderByCreatedAtDesc(Long villageId);
}
