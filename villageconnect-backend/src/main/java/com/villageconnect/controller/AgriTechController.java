package com.villageconnect.controller;

import com.villageconnect.dto.response.EquipmentBookingResponse;
import com.villageconnect.dto.response.EquipmentResponse;
import com.villageconnect.dto.response.MandiPriceResponse;
import com.villageconnect.entity.SoilHealthCard;
import com.villageconnect.service.AgriTechService;
import com.villageconnect.service.MandiPriceService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/agritech")
public class AgriTechController {

    private final AgriTechService agriTechService;
    private final MandiPriceService mandiPriceService;

    public AgriTechController(AgriTechService agriTechService, MandiPriceService mandiPriceService) {
        this.agriTechService = agriTechService;
        this.mandiPriceService = mandiPriceService;
    }

    // --- Mandi Prices ---
    @GetMapping("/mandi-prices")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<List<MandiPriceResponse>> getLatestMandiPrices() {
        return ResponseEntity.ok(mandiPriceService.getLatestPrices());
    }

    // --- Soil Health Cards ---
    @PostMapping(value = "/soil-cards", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('FARMER')")
    public ResponseEntity<SoilHealthCard> uploadSoilCard(@RequestParam("document") MultipartFile document) throws IOException {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(agriTechService.uploadSoilHealthCard(phone, document));
    }

    @GetMapping("/soil-cards/my")
    @PreAuthorize("hasRole('FARMER')")
    public ResponseEntity<List<SoilHealthCard>> getMySoilCards() {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(agriTechService.getMySoilCards(phone));
    }

    // --- Equipment Marketplace ---
    @PostMapping(value = "/equipments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<EquipmentResponse> addEquipment(
            @RequestParam String name,
            @RequestParam String description,
            @RequestParam BigDecimal pricePerHour,
            @RequestParam(required = false) MultipartFile photo
    ) throws IOException {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(agriTechService.addEquipment(phone, name, description, pricePerHour, photo));
    }

    @GetMapping("/equipments/village/{villageId}")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<List<EquipmentResponse>> getAvailableEquipments(@PathVariable Long villageId) {
        return ResponseEntity.ok(agriTechService.getAvailableEquipmentsInVillage(villageId));
    }

    @PutMapping("/equipments/{id}/toggle-availability")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<EquipmentResponse> toggleAvailability(@PathVariable Long id) {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(agriTechService.toggleEquipmentAvailability(id, phone));
    }

    @PostMapping("/equipments/{id}/book")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<EquipmentBookingResponse> bookEquipment(
            @PathVariable Long id,
            @RequestParam int hours,
            @RequestParam int minutes
    ) {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(agriTechService.bookEquipment(id, phone, hours, minutes));
    }

    // --- Booking History (for renter) ---
    @GetMapping("/bookings/my")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<List<EquipmentBookingResponse>> getMyBookings() {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(agriTechService.getMyBookings(phone));
    }

    // --- Owner Booking Log ---
    @GetMapping("/bookings/owner")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<List<EquipmentBookingResponse>> getOwnerBookingLog() {
        String phone = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(agriTechService.getOwnerBookingLog(phone));
    }

    // --- All equipments (including unavailable, for owner view) ---
    @GetMapping("/equipments/village/{villageId}/all")
    @PreAuthorize("hasAnyRole('VILLAGER', 'FARMER', 'PANCHAYAT_ADMIN')")
    public ResponseEntity<List<EquipmentResponse>> getAllEquipments(@PathVariable Long villageId) {
        return ResponseEntity.ok(agriTechService.getAllEquipmentsInVillage(villageId));
    }
}
