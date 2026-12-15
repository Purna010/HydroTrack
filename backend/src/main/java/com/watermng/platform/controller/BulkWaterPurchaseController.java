package com.watermng.platform.controller;

import com.watermng.platform.dto.BulkWaterPurchaseDTO;
import com.watermng.platform.dto.ProcurementSummaryDTO;
import com.watermng.platform.model.BulkWaterPurchase;
import com.watermng.platform.service.BulkWaterPurchaseService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/purchases")
@CrossOrigin(origins = "*", maxAge = 3600)
public class BulkWaterPurchaseController {

    @Autowired
    private BulkWaterPurchaseService bulkWaterPurchaseService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> recordPurchase(@Valid @RequestBody BulkWaterPurchaseDTO dto, Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            BulkWaterPurchase purchase = bulkWaterPurchaseService.recordPurchase(dto, username);
            return ResponseEntity.ok(purchase);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> updatePurchase(@PathVariable Long id, @Valid @RequestBody BulkWaterPurchaseDTO dto, Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            BulkWaterPurchase purchase = bulkWaterPurchaseService.updatePurchase(id, dto, username);
            return ResponseEntity.ok(purchase);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> deletePurchase(@PathVariable Long id, Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            bulkWaterPurchaseService.deletePurchase(id, username);
            return ResponseEntity.ok("Purchase record deleted successfully.");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/apartment/{apartmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> getPurchases(
            @PathVariable Long apartmentId,
            @RequestParam(required = false) Long cycleId,
            Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            List<BulkWaterPurchase> purchases = bulkWaterPurchaseService.getPurchases(apartmentId, cycleId, username);
            return ResponseEntity.ok(purchases);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/apartment/{apartmentId}/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> getProcurementSummary(
            @PathVariable Long apartmentId,
            @RequestParam(required = false) Long cycleId,
            Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            ProcurementSummaryDTO summary = bulkWaterPurchaseService.getProcurementSummary(apartmentId, cycleId, username);
            return ResponseEntity.ok(summary);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
