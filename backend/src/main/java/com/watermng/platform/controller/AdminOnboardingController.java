package com.watermng.platform.controller;

import com.watermng.platform.dto.OnboardResidentRequest;
import com.watermng.platform.model.User;
import com.watermng.platform.service.AdminOnboardingService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;

@RestController
@RequestMapping("/api/admin")
public class AdminOnboardingController {

    @Autowired
    private AdminOnboardingService adminOnboardingService;

    @PostMapping("/onboard-resident")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> onboardResident(@Valid @RequestBody OnboardResidentRequest request, Principal principal) {
        try {
            User resident = adminOnboardingService.onboardResident(request, principal.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(resident);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("An unexpected error occurred during onboarding: " + e.getMessage()));
        }
    }
}
