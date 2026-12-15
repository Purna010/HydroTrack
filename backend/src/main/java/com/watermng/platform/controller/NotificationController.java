package com.watermng.platform.controller;

import com.watermng.platform.model.Alert;
import com.watermng.platform.model.AlertType;
import com.watermng.platform.model.Apartment;
import com.watermng.platform.model.Bill;
import com.watermng.platform.model.Role;
import com.watermng.platform.model.User;
import com.watermng.platform.repository.AlertRepository;
import com.watermng.platform.repository.ApartmentRepository;
import com.watermng.platform.repository.BillRepository;
import com.watermng.platform.repository.UserRepository;
import com.watermng.platform.service.EmailNotificationService;
import com.watermng.platform.service.EmailNotificationService.EmailDispatchRecord;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*", maxAge = 3600)
public class NotificationController {

    @Autowired
    private EmailNotificationService emailNotificationService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private AlertRepository alertRepository;

    @Value("${spring.mail.username:watermng.alerts@gmail.com}")
    private String fromEmail;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    public static class TestEmailRequest {
        private String email;
        private String type;

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
    }

    @PostMapping("/test-email")
    public ResponseEntity<?> sendTestEmail(@RequestBody(required = false) TestEmailRequest request, Principal principal) {
        String targetEmail = null;
        String recipientName = "User";

        if (request != null && request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
            targetEmail = request.getEmail().trim();
        }

        if (principal != null) {
            User user = userRepository.findByUsername(principal.getName())
                .or(() -> userRepository.findByUsernameIgnoreCase(principal.getName()))
                .or(() -> userRepository.findByEmailIgnoreCase(principal.getName()))
                .orElse(null);

            if (user != null) {
                if (targetEmail == null || targetEmail.isEmpty()) {
                    targetEmail = user.getEmail();
                }
                recipientName = user.getFullName() != null && !user.getFullName().isEmpty()
                        ? user.getFullName() : user.getUsername();
            }
        }

        if (targetEmail == null || targetEmail.isEmpty()) {
            targetEmail = "resident@hydrotrack.com";
        }

        String sampleType = request != null && request.getType() != null ? request.getType() : "TEST_EMAIL";
        EmailDispatchRecord record = emailNotificationService.sendTestEmail(targetEmail, recipientName, sampleType);

        return ResponseEntity.ok(record);
    }

    @PostMapping("/bill/{billId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN', 'RESIDENT')")
    public ResponseEntity<?> sendBillNotification(@PathVariable Long billId, Principal principal) {
        Bill bill = billRepository.findById(billId).orElse(null);
        if (bill == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Bill not found with ID: " + billId));
        }

        if (principal != null) {
            User currentUser = userRepository.findByUsername(principal.getName())
                .or(() -> userRepository.findByUsernameIgnoreCase(principal.getName()))
                .or(() -> userRepository.findByEmailIgnoreCase(principal.getName()))
                .orElse(null);

            if (currentUser != null && currentUser.getRole() == Role.RESIDENT) {
                if (bill.getHousehold() == null || currentUser.getHousehold() == null
                        || !bill.getHousehold().getId().equals(currentUser.getHousehold().getId())) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "You can only request email for your own household's bill."));
                }
            }
        }

        String targetEmail = "resident@hydrotrack.com";
        String residentName = "Resident";

        if (bill.getHousehold() != null) {
            User resident = userRepository.findByHouseholdId(bill.getHousehold().getId()).orElse(null);
            if (resident != null) {
                if (resident.getEmail() != null && !resident.getEmail().trim().isEmpty()) {
                    targetEmail = resident.getEmail().trim();
                }
                if (resident.getFullName() != null && !resident.getFullName().trim().isEmpty()) {
                    residentName = resident.getFullName().trim();
                }
            } else if (bill.getHousehold().getResidentName() != null) {
                residentName = bill.getHousehold().getResidentName();
            }
        }

        EmailDispatchRecord record = emailNotificationService.sendBillNotification(bill, targetEmail, residentName);
        return ResponseEntity.ok(record);
    }

    @PostMapping("/bill/cycle/{cycleId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> sendCycleBillNotifications(@PathVariable Long cycleId) {
        List<Bill> bills = billRepository.findByBillingCycleId(cycleId);
        List<EmailDispatchRecord> records = new ArrayList<>();

        for (Bill bill : bills) {
            String targetEmail = "resident@hydrotrack.com";
            String residentName = "Resident";

            if (bill.getHousehold() != null) {
                User resident = userRepository.findByHouseholdId(bill.getHousehold().getId()).orElse(null);
                if (resident != null) {
                    if (resident.getEmail() != null && !resident.getEmail().trim().isEmpty()) {
                        targetEmail = resident.getEmail().trim();
                    }
                    if (resident.getFullName() != null && !resident.getFullName().trim().isEmpty()) {
                        residentName = resident.getFullName().trim();
                    }
                } else if (bill.getHousehold().getResidentName() != null) {
                    residentName = bill.getHousehold().getResidentName();
                }
            }

            records.add(emailNotificationService.sendBillNotification(bill, targetEmail, residentName));
        }

        Map<String, Object> response = new HashMap<>();
        response.put("dispatchedCount", records.size());
        response.put("cycleId", cycleId);
        response.put("records", records);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/alert/{alertId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> sendAlertNotification(@PathVariable Long alertId) {
        Alert alert = alertRepository.findById(alertId).orElse(null);
        if (alert == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Alert not found with ID: " + alertId));
        }

        String targetEmail = "resident@hydrotrack.com";
        String residentName = "Resident";

        if (alert.getHousehold() != null) {
            User resident = userRepository.findByHouseholdId(alert.getHousehold().getId()).orElse(null);
            if (resident != null) {
                if (resident.getEmail() != null && !resident.getEmail().trim().isEmpty()) {
                    targetEmail = resident.getEmail().trim();
                }
                if (resident.getFullName() != null && !resident.getFullName().trim().isEmpty()) {
                    residentName = resident.getFullName().trim();
                }
            }
        }

        EmailDispatchRecord record;
        if (alert.getAlertType() == AlertType.HIGH_CONSUMPTION_THRESHOLD) {
            double threshold = alert.getThresholdValue() != null ? alert.getThresholdValue() : 1.5;
            double excess = Math.max(0, (alert.getConsumption() != null ? alert.getConsumption() : 0.0) - threshold);
            record = emailNotificationService.sendOveruseAlertWithReductionTips(alert, targetEmail, residentName, threshold, excess);
        } else {
            record = emailNotificationService.sendAlertNotification(alert, targetEmail, residentName);
        }

        return ResponseEntity.ok(record);
    }

    @PostMapping("/admin-anomaly-report")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> sendAdminAnomalyReport(@RequestParam Long apartmentId) {
        Apartment apt = apartmentRepository.findById(apartmentId).orElse(null);
        if (apt == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Apartment not found with ID: " + apartmentId));
        }

        List<Alert> alerts = alertRepository.findByApartmentIdOrderByCreatedAtDesc(apartmentId);
        User admin = apt.getAdmin();

        String targetEmail = admin != null && admin.getEmail() != null ? admin.getEmail() : "admin@hydrotrack.com";
        String adminName = admin != null && admin.getFullName() != null ? admin.getFullName() : "Administrator";

        EmailDispatchRecord record = emailNotificationService.sendAdminAnomalyReport(apt.getName(), alerts, targetEmail, adminName);
        return ResponseEntity.ok(record);
    }

    @GetMapping("/email-logs")
    public ResponseEntity<List<EmailDispatchRecord>> getEmailLogs() {
        return ResponseEntity.ok(emailNotificationService.getRecentEmailLogs());
    }

    @GetMapping("/email-config")
    public ResponseEntity<?> getEmailConfig() {
        Map<String, Object> config = new HashMap<>();
        boolean isConfigured = mailPassword != null && !mailPassword.trim().isEmpty();

        config.put("configured", isConfigured);
        config.put("fromEmail", fromEmail);
        config.put("smtpHost", "smtp-relay.brevo.com");
        config.put("smtpPort", 587);
        config.put("provider", "Brevo SMTP Relay / JavaMail");
        config.put("mode", isConfigured ? "LIVE_BREVO_SMTP_DISPATCH" : "SIMULATED_DISPATCH");

        return ResponseEntity.ok(config);
    }
}
