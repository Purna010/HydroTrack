package com.watermng.platform.controller;

import com.watermng.platform.dto.*;
import com.watermng.platform.service.PlatformAdminService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/platform-admin")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class PlatformAdminController {

    @Autowired
    private PlatformAdminService platformAdminService;

    @GetMapping("/dashboard-stats")
    public ResponseEntity<PlatformAdminDashboardDTO> getDashboardStats() {
        PlatformAdminDashboardDTO stats = platformAdminService.getDashboardStats();
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/community-admins")
    public ResponseEntity<List<CommunityAdminDTO>> getAllCommunityAdmins() {
        List<CommunityAdminDTO> admins = platformAdminService.getAllCommunityAdmins();
        return ResponseEntity.ok(admins);
    }

    @PostMapping("/community-admins")
    public ResponseEntity<CommunityAdminDTO> createCommunityAdmin(@Valid @RequestBody CreateCommunityAdminRequest request) {
        CommunityAdminDTO created = platformAdminService.createCommunityAdmin(request);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PutMapping("/community-admins/{id}")
    public ResponseEntity<CommunityAdminDTO> updateCommunityAdmin(
            @PathVariable Long id,
            @RequestBody UpdateCommunityAdminRequest request) {
        CommunityAdminDTO updated = platformAdminService.updateCommunityAdmin(id, request);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/community-admins/{id}/status")
    public ResponseEntity<CommunityAdminDTO> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> statusBody) {
        String status = statusBody.get("status");
        if (status == null || status.trim().isEmpty()) {
            throw new IllegalArgumentException("Status is required");
        }
        CommunityAdminDTO updated = platformAdminService.updateCommunityAdminStatus(id, status);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/community-admins/{id}/approve")
    public ResponseEntity<CommunityAdminDTO> approveCommunityAdmin(@PathVariable Long id) {
        CommunityAdminDTO updated = platformAdminService.updateCommunityAdminStatus(id, "ACTIVE");
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/community-admins/{id}/review")
    public ResponseEntity<CommunityAdminDTO> reviewCommunityAdmin(
            @PathVariable Long id,
            @Valid @RequestBody ReviewVerificationRequest request,
            org.springframework.security.core.Authentication authentication) {
        String reviewer = authentication != null ? authentication.getName() : "platform_admin";
        CommunityAdminDTO updated = platformAdminService.reviewCommunityAdminVerification(id, request, reviewer);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/community-admins/{id}")
    public ResponseEntity<?> deleteCommunityAdmin(@PathVariable Long id) {
        platformAdminService.deleteCommunityAdmin(id);
        return ResponseEntity.ok(Map.of("message", "Community admin successfully deactivated and unlinked from properties."));
    }
}
