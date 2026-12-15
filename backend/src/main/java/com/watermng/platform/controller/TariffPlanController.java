package com.watermng.platform.controller;

import com.watermng.platform.dto.TariffPlanRequest;
import com.watermng.platform.model.TariffPlan;
import com.watermng.platform.service.TariffPlanService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tariffs")
@CrossOrigin(origins = "*", maxAge = 3600)
public class TariffPlanController {

    @Autowired
    private TariffPlanService tariffPlanService;

    @GetMapping("/apartment/{apartmentId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getTariffForApartment(@PathVariable Long apartmentId, Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            TariffPlan tariff = tariffPlanService.getTariffForApartment(apartmentId, username);
            return ResponseEntity.ok(tariff);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> saveOrUpdateTariff(@Valid @RequestBody TariffPlanRequest request, Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            TariffPlan saved = tariffPlanService.saveOrUpdateTariff(request, username);
            return ResponseEntity.ok(saved);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
