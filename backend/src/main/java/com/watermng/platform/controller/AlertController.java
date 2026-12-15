package com.watermng.platform.controller;

import com.watermng.platform.dto.AlertSettingRequest;
import com.watermng.platform.model.Alert;
import com.watermng.platform.model.AlertSetting;
import com.watermng.platform.service.AlertEngineService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    @Autowired
    private AlertEngineService alertEngineService;

    @GetMapping("/apartment/{apartmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<List<Alert>> getApartmentAlerts(@PathVariable Long apartmentId) {
        return ResponseEntity.ok(alertEngineService.getAlertsByApartment(apartmentId));
    }

    @GetMapping("/household/{householdId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESIDENT')")
    public ResponseEntity<List<Alert>> getHouseholdAlerts(@PathVariable Long householdId) {
        return ResponseEntity.ok(alertEngineService.getAlertsByHousehold(householdId));
    }

    @PostMapping("/{alertId}/acknowledge")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESIDENT')")
    public ResponseEntity<?> acknowledgeAlert(@PathVariable Long alertId, Principal principal) {
        try {
            Alert alert = alertEngineService.acknowledgeAlert(alertId, principal != null ? principal.getName() : "USER");
            return ResponseEntity.ok(alert);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/{alertId}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESIDENT')")
    public ResponseEntity<?> resolveAlert(@PathVariable Long alertId, Principal principal) {
        try {
            Alert alert = alertEngineService.resolveAlert(alertId, principal != null ? principal.getName() : "USER");
            return ResponseEntity.ok(alert);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/apartment/{apartmentId}/trigger-audit")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> triggerLeakAudit(@PathVariable Long apartmentId, Principal principal) {
        try {
            List<Alert> flagged = alertEngineService.runLeakDetectionAudit(apartmentId, principal.getName());
            return ResponseEntity.ok(flagged);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Leak audit failed: " + e.getMessage()));
        }
    }

    @GetMapping("/apartment/{apartmentId}/settings")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> getAlertSettings(@PathVariable Long apartmentId) {
        try {
            AlertSetting settings = alertEngineService.getAlertSettings(apartmentId);
            return ResponseEntity.ok(settings);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/apartment/{apartmentId}/settings")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> updateAlertSettings(
            @PathVariable Long apartmentId,
            @Valid @RequestBody AlertSettingRequest request) {
        try {
            AlertSetting updated = alertEngineService.updateAlertSettings(apartmentId, request);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }
}
