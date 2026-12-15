package com.watermng.platform.service;

import com.watermng.platform.dto.*;
import com.watermng.platform.model.Role;
import com.watermng.platform.model.User;
import com.watermng.platform.repository.UserRepository;
import com.watermng.platform.security.JwtUtils;
import com.watermng.platform.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Random;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private EmailNotificationService emailNotificationService;

    @Transactional
    public String registerUser(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Username is already taken");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email is already in use");
        }

        Role role;
        if (request.getRole() == null || request.getRole().trim().isEmpty()) {
            role = Role.ADMIN;
        } else {
            try {
                role = Role.valueOf(request.getRole().trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Invalid role. Role must be ADMIN or RESIDENT");
            }
        }

        User user = new User();
        user.setUsername(request.getUsername().trim());
        user.setEmail(request.getEmail().trim());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName() != null ? request.getFullName().trim() : request.getUsername().trim());
        user.setRole(role);

        if (role == Role.ADMIN) {
            user.setStatus("PENDING_VERIFICATION");
            String code = String.format("%06d", new Random().nextInt(900000) + 100000);
            user.setVerificationCode(code);
            userRepository.save(user);

            emailNotificationService.sendAdminVerificationEmail(user.getEmail(), user.getFullName(), code);
            return "User registered successfully";
        } else {
            user.setStatus("ACTIVE");
            userRepository.save(user);
            return "User registered successfully";
        }
    }

    public JwtResponse authenticateUser(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = jwtUtils.generateJwtToken(authentication);

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        String role = userDetails.getAuthorities().iterator().next().getAuthority().replace("ROLE_", "");

        User user = userRepository.findById(userDetails.getId()).orElse(null);
        String status = user != null && user.getStatus() != null ? user.getStatus() : "ACTIVE";

        return new JwtResponse(
            jwt,
            userDetails.getId(),
            userDetails.getUsername(),
            userDetails.getEmail(),
            role,
            status
        );
    }

    @Transactional
    public String verifyCommunityAdmin(VerifyAdminRequest request) {
        String identifier = request.getEmail() != null && !request.getEmail().trim().isEmpty()
                ? request.getEmail().trim()
                : (request.getUsername() != null ? request.getUsername().trim() : null);

        if (identifier == null || identifier.isEmpty()) {
            throw new IllegalArgumentException("Username or email is required for verification");
        }

        User user = userRepository.findByEmailIgnoreCase(identifier)
                .or(() -> userRepository.findByUsernameIgnoreCase(identifier))
                .orElseThrow(() -> new IllegalArgumentException("Community admin account not found"));

        if (user.getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("Verification is only required for Community Administrators");
        }

        if ("ACTIVE".equalsIgnoreCase(user.getStatus())) {
            return "Community Admin account is already verified and active.";
        }

        if (user.getVerificationCode() == null || !user.getVerificationCode().equals(request.getCode().trim())) {
            throw new IllegalArgumentException("Invalid or expired 6-digit verification code");
        }

        user.setStatus("ACTIVE");
        user.setVerifiedAt(LocalDateTime.now());
        user.setVerificationCode(null);
        userRepository.save(user);

        return "Community Admin successfully verified! You can now access apartment and household management.";
    }

    @Transactional
    public String resendAdminVerificationCode(String identifier) {
        if (identifier == null || identifier.trim().isEmpty()) {
            throw new IllegalArgumentException("Username or email is required");
        }

        User user = userRepository.findByEmailIgnoreCase(identifier.trim())
                .or(() -> userRepository.findByUsernameIgnoreCase(identifier.trim()))
                .orElseThrow(() -> new IllegalArgumentException("Community admin account not found"));

        if (user.getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("Verification is only required for Community Administrators");
        }

        if ("ACTIVE".equalsIgnoreCase(user.getStatus())) {
            return "Account is already active and verified.";
        }

        String code = String.format("%06d", new Random().nextInt(900000) + 100000);
        user.setVerificationCode(code);
        userRepository.save(user);

        emailNotificationService.sendAdminVerificationEmail(user.getEmail(), user.getFullName(), code);
        return "A new 6-digit verification code has been dispatched to " + user.getEmail();
    }

    @Transactional
    public String submitVerificationDocuments(SubmitVerificationDocumentsRequest request, String currentUsername) {
        String identifier = currentUsername != null && !currentUsername.trim().isEmpty()
                ? currentUsername.trim()
                : (request.getEmail() != null && !request.getEmail().trim().isEmpty()
                    ? request.getEmail().trim()
                    : request.getUsername());

        if (identifier == null || identifier.trim().isEmpty()) {
            throw new IllegalArgumentException("User identification is required to submit verification documents.");
        }

        User user = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByUsernameIgnoreCase(identifier))
                .or(() -> userRepository.findByEmailIgnoreCase(identifier))
                .orElseThrow(() -> new IllegalArgumentException("Community admin account not found for: " + identifier));

        if (user.getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("Document verification is only required for Community Administrators.");
        }

        user.setGovtIdType(request.getGovtIdType().trim());
        user.setGovtIdNumber(request.getGovtIdNumber().trim());
        user.setGovtIdDocument(request.getGovtIdDocument().trim());
        user.setHouseBondType(request.getHouseBondType().trim());
        user.setHouseBondNumber(request.getHouseBondNumber().trim());
        user.setHouseBondDocument(request.getHouseBondDocument().trim());

        if (request.getCommunityName() != null && !request.getCommunityName().trim().isEmpty()) {
            user.setCommunityName(request.getCommunityName().trim());
        }
        if (request.getCommunityAddress() != null && !request.getCommunityAddress().trim().isEmpty()) {
            user.setCommunityAddress(request.getCommunityAddress().trim());
        }
        if (request.getRemarks() != null && !request.getRemarks().trim().isEmpty()) {
            user.setVerificationRemarks(request.getRemarks().trim());
        }

        user.setStatus("PENDING_VERIFICATION");
        userRepository.save(user);

        return "Verification documents submitted successfully. Your submission is now under review by the platform administrator.";
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getVerificationDetails(String username) {
        User user = userRepository.findByUsername(username)
                .or(() -> userRepository.findByUsernameIgnoreCase(username))
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        java.util.Map<String, Object> details = new java.util.HashMap<>();
        details.put("username", user.getUsername());
        details.put("email", user.getEmail());
        details.put("fullName", user.getFullName());
        details.put("role", user.getRole().name());
        details.put("status", user.getStatus());
        details.put("govtIdType", user.getGovtIdType());
        details.put("govtIdNumber", user.getGovtIdNumber());
        details.put("govtIdDocument", user.getGovtIdDocument());
        details.put("houseBondType", user.getHouseBondType());
        details.put("houseBondNumber", user.getHouseBondNumber());
        details.put("houseBondDocument", user.getHouseBondDocument());
        details.put("communityName", user.getCommunityName());
        details.put("communityAddress", user.getCommunityAddress());
        details.put("verificationRemarks", user.getVerificationRemarks());
        details.put("adminReviewComments", user.getAdminReviewComments());
        details.put("verifiedAt", user.getVerifiedAt());
        details.put("reviewedAt", user.getReviewedAt());
        details.put("reviewedBy", user.getReviewedBy());

        return details;
    }

    @Transactional(readOnly = true)
    public ProfileResponse getUserProfile(String username) {
        User user = userRepository.findByUsername(username)
            .or(() -> userRepository.findByUsernameIgnoreCase(username))
            .or(() -> userRepository.findByEmailIgnoreCase(username))
            .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        ProfileResponse response = new ProfileResponse();
        response.setId(user.getId());
        response.setUsername(user.getUsername());
        response.setEmail(user.getEmail());
        response.setFullName(user.getFullName());
        response.setRole(user.getRole().name());
        response.setStatus(user.getStatus() != null ? user.getStatus() : "ACTIVE");

        if (user.getHousehold() != null) {
            response.setHouseholdId(user.getHousehold().getId());
            response.setFlatNumber(user.getHousehold().getFlatNumber());
            if (user.getHousehold().getApartment() != null) {
                response.setApartmentId(user.getHousehold().getApartment().getId());
                response.setApartmentName(user.getHousehold().getApartment().getName());
            }
        }

        return response;
    }

    @Transactional
    public ProfileResponse updateUserProfile(String username, UpdateProfileRequest request) {
        User user = userRepository.findByUsername(username)
            .or(() -> userRepository.findByUsernameIgnoreCase(username))
            .or(() -> userRepository.findByEmailIgnoreCase(username))
            .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
            String newEmail = request.getEmail().trim();
            if (!newEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(newEmail)) {
                throw new IllegalArgumentException("Email already taken: " + newEmail);
            }
            user.setEmail(newEmail);
        }
        if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        userRepository.save(user);
        return getUserProfile(user.getUsername());
    }
}
