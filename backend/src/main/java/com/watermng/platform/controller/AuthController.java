package com.watermng.platform.controller;

import com.watermng.platform.dto.*;
import com.watermng.platform.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@Valid @RequestBody RegisterRequest request) {
        try {
            String result = authService.registerUser(request);
            return ResponseEntity.ok(new MessageResponse(result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest request) {
        try {
            JwtResponse jwtResponse = authService.authenticateUser(request);
            return ResponseEntity.ok(jwtResponse);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(new MessageResponse("Invalid credentials or login failed: " + e.getMessage()));
        }
    }

    @PostMapping("/verify-admin")
    public ResponseEntity<?> verifyAdmin(@Valid @RequestBody VerifyAdminRequest request) {
        try {
            String result = authService.verifyCommunityAdmin(request);
            return ResponseEntity.ok(new MessageResponse(result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<?> resendVerification(@RequestBody Map<String, String> payload) {
        String identifier = payload.get("identifier");
        if (identifier == null || identifier.trim().isEmpty()) {
            identifier = payload.get("email");
        }
        if (identifier == null || identifier.trim().isEmpty()) {
            identifier = payload.get("username");
        }
        try {
            String result = authService.resendAdminVerificationCode(identifier);
            return ResponseEntity.ok(new MessageResponse(result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @GetMapping("/verification-status")
    public ResponseEntity<?> getVerificationStatus(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(new MessageResponse("Unauthorized"));
        }
        try {
            ProfileResponse profile = authService.getUserProfile(principal.getName());
            boolean isVerified = "ACTIVE".equalsIgnoreCase(profile.getStatus());
            return ResponseEntity.ok(Map.of(
                "status", profile.getStatus(),
                "role", profile.getRole(),
                "isVerified", isVerified,
                "email", profile.getEmail()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/submit-verification-documents")
    public ResponseEntity<?> submitVerificationDocuments(@Valid @RequestBody SubmitVerificationDocumentsRequest request, Principal principal) {
        try {
            String currentUsername = principal != null ? principal.getName() : null;
            String result = authService.submitVerificationDocuments(request, currentUsername);
            return ResponseEntity.ok(new MessageResponse(result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @GetMapping("/verification-details")
    public ResponseEntity<?> getVerificationDetails(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(new MessageResponse("Unauthorized"));
        }
        try {
            Map<String, Object> details = authService.getVerificationDetails(principal.getName());
            return ResponseEntity.ok(details);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getUserProfile(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(new MessageResponse("Unauthorized"));
        }
        try {
            ProfileResponse profile = authService.getUserProfile(principal.getName());
            return ResponseEntity.ok(profile);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateUserProfile(Principal principal, @RequestBody UpdateProfileRequest request) {
        if (principal == null) {
            return ResponseEntity.status(401).body(new MessageResponse("Unauthorized"));
        }
        try {
            ProfileResponse profile = authService.updateUserProfile(principal.getName(), request);
            return ResponseEntity.ok(profile);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    public static class MessageResponse {
        private String message;

        public MessageResponse(String message) {
            this.message = message;
        }

        public String getMessage() {
            return message;
        }

        public void setMessage(String message) {
            this.message = message;
        }
    }
}
