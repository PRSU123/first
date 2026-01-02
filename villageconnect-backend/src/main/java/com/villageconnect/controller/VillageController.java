package com.villageconnect.controller;

import com.villageconnect.entity.Village;
import com.villageconnect.repository.VillageRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/villages")
public class VillageController {

    private final VillageRepository villageRepository;

    public VillageController(VillageRepository villageRepository) {
        this.villageRepository = villageRepository;
    }

    @GetMapping
    public ResponseEntity<List<Village>> getAllVillages() {
        return ResponseEntity.ok(villageRepository.findAll());
    }

    @PostMapping
    @PreAuthorize("hasRole('PANCHAYAT_ADMIN')")
    public ResponseEntity<Village> addVillage(
            @RequestParam String name,
            @RequestParam String district,
            @RequestParam String state,
            @RequestParam(required = false) String block,
            @RequestParam(required = false) String pincode
    ) {
        Village village = new Village();
        village.setName(name);
        village.setBlock(block);
        village.setDistrict(district);
        village.setState(state);
        village.setPincode(pincode);
        return ResponseEntity.ok(villageRepository.save(village));
    }
}
