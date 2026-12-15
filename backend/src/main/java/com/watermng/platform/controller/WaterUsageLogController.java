package com.watermng.platform.controller;

import com.watermng.platform.dto.CsvUploadResponse;
import com.watermng.platform.dto.WaterUsageLogRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.UserRepository;
import com.watermng.platform.service.WaterUsageLogService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class WaterUsageLogController {

    @Autowired
    private WaterUsageLogService waterUsageLogService;

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/households/{householdId}/readings")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESIDENT')")
    public ResponseEntity<?> addManualReading(
            @PathVariable Long householdId,
            @Valid @RequestBody WaterUsageLogRequest request,
            Principal principal) {
        try {
            User user = userRepository.findByUsername(principal.getName())
                .or(() -> userRepository.findByUsernameIgnoreCase(principal.getName()))
                .or(() -> userRepository.findByEmailIgnoreCase(principal.getName()))
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + principal.getName()));
            if (user.getRole() == Role.RESIDENT) {
                if (user.getHousehold() == null || !user.getHousehold().getId().equals(householdId)) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new AuthController.MessageResponse("You can only log meter readings for your own household."));
                }
            }
            WaterUsageLog log = waterUsageLogService.addManualReading(householdId, request, principal.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(log);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/apartments/{apartmentId}/readings/bulk")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> uploadBulkCsv(
            @PathVariable Long apartmentId,
            @RequestParam("file") MultipartFile file,
            Principal principal) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse("Please upload a valid CSV file."));
        }
        try {
            CsvUploadResponse response = waterUsageLogService.uploadBulkCsv(apartmentId, file, principal.getName());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new AuthController.MessageResponse("Bulk upload failed: " + e.getMessage()));
        }
    }

    @GetMapping("/households/{householdId}/readings")
    public ResponseEntity<List<WaterUsageLog>> getReadingsHistory(@PathVariable Long householdId) {
        List<WaterUsageLog> logs = waterUsageLogService.getReadingsByHouseholdId(householdId);
        return ResponseEntity.ok(logs);
    }
}
