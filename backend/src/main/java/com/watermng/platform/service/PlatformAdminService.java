package com.watermng.platform.service;

import com.watermng.platform.dto.*;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class PlatformAdminService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private BulkWaterPurchaseRepository bulkWaterPurchaseRepository;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailNotificationService emailNotificationService;

    @Transactional(readOnly = true)
    public PlatformAdminDashboardDTO getDashboardStats() {
        PlatformAdminDashboardDTO dto = new PlatformAdminDashboardDTO();

        List<Apartment> apartments = apartmentRepository.findAll();
        List<User> communityAdmins = userRepository.findByRole(Role.ADMIN);

        dto.setTotalApartments(apartments.size());
        dto.setTotalCommunityAdmins(communityAdmins.size());

        long totalHh = 0;
        long totalMeters = 0;
        double totalPurchasedKl = 0.0;
        double totalBilledKl = 0.0;
        double totalBilledRev = 0.0;
        double totalPaidRev = 0.0;
        long totalActiveAlerts = 0;

        List<PlatformAdminDashboardDTO.CommunitySummaryDTO> summaries = new ArrayList<>();

        for (Apartment apt : apartments) {
            PlatformAdminDashboardDTO.CommunitySummaryDTO summary = new PlatformAdminDashboardDTO.CommunitySummaryDTO();
            summary.setApartmentId(apt.getId());
            summary.setApartmentName(apt.getName());
            summary.setApartmentAddress(apt.getAddress());
            summary.setTotalFlats(apt.getTotalFlats() != null ? apt.getTotalFlats() : 0);

            if (apt.getAdmin() != null) {
                summary.setAdminUsername(apt.getAdmin().getUsername());
                summary.setAdminFullName(apt.getAdmin().getFullName() != null ? apt.getAdmin().getFullName() : apt.getAdmin().getUsername());
                summary.setAdminEmail(apt.getAdmin().getEmail());
                summary.setAdminStatus(apt.getAdmin().getStatus());
            } else {
                summary.setAdminUsername("Unassigned");
                summary.setAdminFullName("No Admin Assigned");
                summary.setAdminEmail("-");
                summary.setAdminStatus("UNASSIGNED");
            }

            List<Household> households = householdRepository.findByApartmentId(apt.getId());
            summary.setOnboardedFlats(households.size());
            totalHh += households.size();

            int activeMeters = (int) households.stream()
                .filter(h -> h.getMeterNumber() != null && h.getMeterStatus() == MeterStatus.ACTIVE)
                .count();
            summary.setActiveMeters(activeMeters);
            totalMeters += activeMeters;

            List<Bill> bills = billRepository.findByHouseholdApartmentId(apt.getId());
            double aptBilledKl = bills.stream().mapToDouble(b -> b.getTotalConsumptionKl() != null ? b.getTotalConsumptionKl() : 0.0).sum();
            double aptBilledRev = bills.stream().mapToDouble(b -> b.getTotalAmount() != null ? b.getTotalAmount() : 0.0).sum();
            double aptPaidRev = bills.stream()
                .filter(b -> b.getStatus() == PaymentStatus.PAID)
                .mapToDouble(b -> b.getTotalAmount() != null ? b.getTotalAmount() : 0.0)
                .sum();

            summary.setBilledVolumeKl(Math.round(aptBilledKl * 100.0) / 100.0);
            summary.setBilledRevenue(Math.round(aptBilledRev * 100.0) / 100.0);
            summary.setCollectedRevenue(Math.round(aptPaidRev * 100.0) / 100.0);
            summary.setCollectionRate(aptBilledRev > 0 ? (int) Math.round((aptPaidRev / aptBilledRev) * 100) : 0);

            totalBilledKl += aptBilledKl;
            totalBilledRev += aptBilledRev;
            totalPaidRev += aptPaidRev;

            long activeAlerts = alertRepository.countByApartmentIdAndStatus(apt.getId(), AlertStatus.ACTIVE);
            summary.setLeakAlertsCount(activeAlerts);
            totalActiveAlerts += activeAlerts;

            List<BulkWaterPurchase> purchases = bulkWaterPurchaseRepository.findByApartmentIdOrderByPurchaseDateDesc(apt.getId());
            double aptPurchasedKl = purchases.stream().mapToDouble(p -> p.getVolumeKl() != null ? p.getVolumeKl() : 0.0).sum();
            totalPurchasedKl += aptPurchasedKl;

            summaries.add(summary);
        }

        dto.setTotalHouseholds(totalHh);
        dto.setTotalActiveMeters(totalMeters);
        dto.setTotalWaterPurchasedKl(Math.round(totalPurchasedKl * 100.0) / 100.0);
        dto.setTotalWaterBilledKl(Math.round(totalBilledKl * 100.0) / 100.0);
        dto.setTotalRevenueBilled(Math.round(totalBilledRev * 100.0) / 100.0);
        dto.setTotalRevenueCollected(Math.round(totalPaidRev * 100.0) / 100.0);
        dto.setCollectionRate(totalBilledRev > 0 ? (int) Math.round((totalPaidRev / totalBilledRev) * 100) : 0);

        double lossKl = Math.max(0.0, totalPurchasedKl - totalBilledKl);
        dto.setOverallDistributionLossKl(Math.round(lossKl * 100.0) / 100.0);
        dto.setOverallDistributionLossPercent(totalPurchasedKl > 0 ? (int) Math.round((lossKl / totalPurchasedKl) * 100) : 0);
        dto.setActiveLeakAlertsCount(totalActiveAlerts);

        dto.setCommunitySummaries(summaries);
        return dto;
    }

    @Transactional(readOnly = true)
    public List<CommunityAdminDTO> getAllCommunityAdmins() {
        List<User> admins = userRepository.findByRole(Role.ADMIN);
        List<CommunityAdminDTO> result = new ArrayList<>();

        for (User admin : admins) {
            CommunityAdminDTO dto = mapToCommunityAdminDTO(admin);
            result.add(dto);
        }
        return result;
    }

    @Transactional
    public CommunityAdminDTO createCommunityAdmin(CreateCommunityAdminRequest request) {
        String username = request.getUsername().trim();
        String email = request.getEmail().trim();

        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Username '" + username + "' is already taken.");
        }
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email '" + email + "' is already registered.");
        }

        User adminUser = new User();
        adminUser.setUsername(username);
        adminUser.setPassword(passwordEncoder.encode(request.getPassword()));
        adminUser.setEmail(email);
        adminUser.setFullName(request.getFullName().trim());
        adminUser.setRole(Role.ADMIN);
        adminUser.setStatus("ACTIVE");
        adminUser.setVerifiedAt(LocalDateTime.now());
        User savedAdmin = userRepository.save(adminUser);

        if (request.getApartmentId() != null) {
            Apartment existingApt = apartmentRepository.findById(request.getApartmentId())
                .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + request.getApartmentId()));
            existingApt.setAdmin(savedAdmin);
            apartmentRepository.save(existingApt);
        } else if (request.getApartmentName() != null && !request.getApartmentName().trim().isEmpty()) {
            Apartment newApt = new Apartment();
            newApt.setName(request.getApartmentName().trim());
            newApt.setAddress(request.getApartmentAddress() != null && !request.getApartmentAddress().trim().isEmpty() 
                    ? request.getApartmentAddress().trim() : "Managed Community Property");
            newApt.setTotalFlats(request.getTotalFlats() != null ? request.getTotalFlats() : 20);
            newApt.setAdmin(savedAdmin);
            apartmentRepository.save(newApt);
        }

        return mapToCommunityAdminDTO(savedAdmin);
    }

    @Transactional
    public CommunityAdminDTO updateCommunityAdmin(Long id, UpdateCommunityAdminRequest request) {
        User admin = userRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Community admin not found with ID: " + id));

        if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
            admin.setFullName(request.getFullName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
            String newEmail = request.getEmail().trim();
            if (!newEmail.equalsIgnoreCase(admin.getEmail()) && userRepository.existsByEmail(newEmail)) {
                throw new IllegalArgumentException("Email '" + newEmail + "' is already in use.");
            }
            admin.setEmail(newEmail);
        }
        if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
            admin.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        if (request.getStatus() != null && !request.getStatus().trim().isEmpty()) {
            String newStatus = request.getStatus().trim().toUpperCase();
            admin.setStatus(newStatus);
            if ("ACTIVE".equalsIgnoreCase(newStatus)) {
                admin.setVerificationCode(null);
                if (admin.getVerifiedAt() == null) {
                    admin.setVerifiedAt(LocalDateTime.now());
                }
            }
        }

        User updatedAdmin = userRepository.save(admin);

        if (request.getApartmentId() != null) {
            List<Apartment> currentApts = apartmentRepository.findByAdminId(updatedAdmin.getId());
            for (Apartment ca : currentApts) {
                if (!ca.getId().equals(request.getApartmentId())) {
                    ca.setAdmin(null);
                    apartmentRepository.save(ca);
                }
            }

            Apartment targetApt = apartmentRepository.findById(request.getApartmentId())
                .orElseThrow(() -> new IllegalArgumentException("Target apartment not found with ID: " + request.getApartmentId()));
            targetApt.setAdmin(updatedAdmin);
            apartmentRepository.save(targetApt);
        }

        return mapToCommunityAdminDTO(updatedAdmin);
    }

    @Transactional
    public CommunityAdminDTO updateCommunityAdminStatus(Long id, String status) {
        User admin = userRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Community admin not found with ID: " + id));
        String upperStatus = status.toUpperCase();
        admin.setStatus(upperStatus);
        if ("ACTIVE".equalsIgnoreCase(upperStatus)) {
            admin.setVerificationCode(null);
            if (admin.getVerifiedAt() == null) {
                admin.setVerifiedAt(LocalDateTime.now());
            }
        }
        User saved = userRepository.save(admin);
        return mapToCommunityAdminDTO(saved);
    }

    @Transactional
    public void deleteCommunityAdmin(Long id) {
        User admin = userRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Community admin not found with ID: " + id));

        List<Apartment> apts = apartmentRepository.findByAdminId(admin.getId());
        for (Apartment a : apts) {
            a.setAdmin(null);
            apartmentRepository.save(a);
        }

        admin.setStatus("INACTIVE");
        userRepository.save(admin);
    }

    @Transactional
    public CommunityAdminDTO reviewCommunityAdminVerification(Long id, ReviewVerificationRequest request, String reviewerUsername) {
        User admin = userRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Community admin not found with ID: " + id));

        String decision = request.getDecision().trim().toUpperCase();
        String comments = request.getComments() != null ? request.getComments().trim() : "";
        LocalDateTime now = LocalDateTime.now();

        admin.setReviewedAt(now);
        admin.setReviewedBy(reviewerUsername != null ? reviewerUsername : "platform_admin");
        admin.setAdminReviewComments(comments);

        if ("ACCEPT".equals(decision) || "APPROVED".equals(decision) || "APPROVE".equals(decision)) {
            admin.setStatus("ACTIVE");
            admin.setVerifiedAt(now);
            admin.setVerificationCode(null);
            User saved = userRepository.save(admin);

            List<Apartment> apts = apartmentRepository.findByAdminId(saved.getId());
            String aptName = !apts.isEmpty() ? apts.get(0).getName() : (saved.getCommunityName() != null ? saved.getCommunityName() : "Community");

            if (saved.getEmail() != null && !saved.getEmail().trim().isEmpty()) {
                try {
                    emailNotificationService.sendAdminApprovalEmail(saved.getEmail(), saved.getFullName(), aptName, comments);
                } catch (Exception ignored) {
                }
            }
            return mapToCommunityAdminDTO(saved);
        } else if ("REJECT".equals(decision) || "REJECTED".equals(decision)) {
            if (comments.isEmpty()) {
                throw new IllegalArgumentException("Comments explaining the rejection reason are required.");
            }
            admin.setStatus("REJECTED");
            User saved = userRepository.save(admin);

            if (saved.getEmail() != null && !saved.getEmail().trim().isEmpty()) {
                try {
                    emailNotificationService.sendAdminRejectionEmail(saved.getEmail(), saved.getFullName(), comments);
                } catch (Exception ignored) {
                }
            }
            return mapToCommunityAdminDTO(saved);
        } else {
            throw new IllegalArgumentException("Invalid decision: " + request.getDecision() + ". Expected ACCEPT or REJECT.");
        }
    }

    private CommunityAdminDTO mapToCommunityAdminDTO(User admin) {
        CommunityAdminDTO dto = new CommunityAdminDTO();
        dto.setId(admin.getId());
        dto.setUsername(admin.getUsername());
        dto.setFullName(admin.getFullName() != null ? admin.getFullName() : admin.getUsername());
        dto.setEmail(admin.getEmail());
        dto.setRole(admin.getRole().name());
        dto.setStatus(admin.getStatus() != null ? admin.getStatus() : "ACTIVE");
        dto.setCreatedAt(admin.getCreatedAt());

        dto.setGovtIdType(admin.getGovtIdType());
        dto.setGovtIdNumber(admin.getGovtIdNumber());
        dto.setGovtIdDocument(admin.getGovtIdDocument());
        dto.setHouseBondType(admin.getHouseBondType());
        dto.setHouseBondNumber(admin.getHouseBondNumber());
        dto.setHouseBondDocument(admin.getHouseBondDocument());
        dto.setCommunityName(admin.getCommunityName());
        dto.setCommunityAddress(admin.getCommunityAddress());
        dto.setVerificationRemarks(admin.getVerificationRemarks());
        dto.setAdminReviewComments(admin.getAdminReviewComments());
        dto.setVerifiedAt(admin.getVerifiedAt());
        dto.setReviewedAt(admin.getReviewedAt());
        dto.setReviewedBy(admin.getReviewedBy());

        List<Apartment> apts = apartmentRepository.findByAdminId(admin.getId());
        if (!apts.isEmpty()) {
            Apartment apt = apts.get(0);
            dto.setApartmentId(apt.getId());
            dto.setApartmentName(apt.getName());
            dto.setApartmentAddress(apt.getAddress());
            dto.setTotalFlats(apt.getTotalFlats());

            List<Household> households = householdRepository.findByApartmentId(apt.getId());
            dto.setHouseholdCount(households.size());
            int activeMeters = (int) households.stream()
                .filter(h -> h.getMeterNumber() != null && h.getMeterStatus() == MeterStatus.ACTIVE)
                .count();
            dto.setActiveMeterCount(activeMeters);

            List<Bill> bills = billRepository.findByHouseholdApartmentId(apt.getId());
            double totalKl = bills.stream().mapToDouble(b -> b.getTotalConsumptionKl() != null ? b.getTotalConsumptionKl() : 0.0).sum();
            double billedRev = bills.stream().mapToDouble(b -> b.getTotalAmount() != null ? b.getTotalAmount() : 0.0).sum();
            double paidRev = bills.stream()
                .filter(b -> b.getStatus() == PaymentStatus.PAID)
                .mapToDouble(b -> b.getTotalAmount() != null ? b.getTotalAmount() : 0.0)
                .sum();

            dto.setTotalConsumptionKl(Math.round(totalKl * 100.0) / 100.0);
            dto.setTotalRevenueBilled(Math.round(billedRev * 100.0) / 100.0);
            dto.setTotalRevenueCollected(Math.round(paidRev * 100.0) / 100.0);
        } else {
            dto.setApartmentName(admin.getCommunityName() != null ? admin.getCommunityName() : "No Assigned Community");
            dto.setApartmentAddress(admin.getCommunityAddress() != null ? admin.getCommunityAddress() : "-");
            dto.setTotalFlats(0);
        }

        return dto;
    }
}
