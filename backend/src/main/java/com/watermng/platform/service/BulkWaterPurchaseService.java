package com.watermng.platform.service;

import com.watermng.platform.dto.BulkWaterPurchaseDTO;
import com.watermng.platform.dto.ProcurementSummaryDTO;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BulkWaterPurchaseService {

    @Autowired
    private BulkWaterPurchaseRepository bulkWaterPurchaseRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private BillingCycleRepository billingCycleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private WaterUsageLogRepository waterUsageLogRepository;

    @Transactional
    public BulkWaterPurchase recordPurchase(BulkWaterPurchaseDTO dto, String username) {
        Apartment apartment = apartmentRepository.findById(dto.getApartmentId())
                .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + dto.getApartmentId()));

        User user = validateApartmentAccess(apartment, username);

        BillingCycle cycle = null;
        if (dto.getBillingCycleId() != null) {
            cycle = billingCycleRepository.findById(dto.getBillingCycleId()).orElse(null);
        }

        BulkWaterPurchase purchase = new BulkWaterPurchase();
        purchase.setApartment(apartment);
        purchase.setBillingCycle(cycle);
        if (dto.getSourceType() != null) {
            purchase.setSourceType(dto.getSourceType());
        }
        purchase.setVendorName(dto.getVendorName());
        purchase.setPurchaseDate(dto.getPurchaseDate());
        purchase.setVolumeKl(dto.getVolumeKl());
        purchase.setUnitCostPerKl(dto.getUnitCostPerKl());

        double totalCost = Math.round((dto.getVolumeKl() * dto.getUnitCostPerKl()) * 100.0) / 100.0;
        purchase.setTotalCost(totalCost);
        purchase.setChallanNumber(dto.getChallanNumber());
        if (dto.getPaymentStatus() != null) {
            purchase.setPaymentStatus(dto.getPaymentStatus());
        }
        if (dto.getPaymentMethod() != null) {
            purchase.setPaymentMethod(dto.getPaymentMethod());
        }
        purchase.setNotes(dto.getNotes());
        purchase.setRecordedBy(user);

        return bulkWaterPurchaseRepository.save(purchase);
    }

    @Transactional
    public BulkWaterPurchase updatePurchase(Long purchaseId, BulkWaterPurchaseDTO dto, String username) {
        BulkWaterPurchase purchase = bulkWaterPurchaseRepository.findById(purchaseId)
                .orElseThrow(() -> new IllegalArgumentException("Purchase record not found with ID: " + purchaseId));

        validateApartmentAccess(purchase.getApartment(), username);

        if (dto.getBillingCycleId() != null) {
            purchase.setBillingCycle(billingCycleRepository.findById(dto.getBillingCycleId()).orElse(null));
        }
        if (dto.getSourceType() != null) {
            purchase.setSourceType(dto.getSourceType());
        }
        purchase.setVendorName(dto.getVendorName());
        purchase.setPurchaseDate(dto.getPurchaseDate());
        purchase.setVolumeKl(dto.getVolumeKl());
        purchase.setUnitCostPerKl(dto.getUnitCostPerKl());

        double totalCost = Math.round((dto.getVolumeKl() * dto.getUnitCostPerKl()) * 100.0) / 100.0;
        purchase.setTotalCost(totalCost);
        purchase.setChallanNumber(dto.getChallanNumber());
        if (dto.getPaymentStatus() != null) {
            purchase.setPaymentStatus(dto.getPaymentStatus());
        }
        if (dto.getPaymentMethod() != null) {
            purchase.setPaymentMethod(dto.getPaymentMethod());
        }
        purchase.setNotes(dto.getNotes());

        return bulkWaterPurchaseRepository.save(purchase);
    }

    @Transactional
    public void deletePurchase(Long purchaseId, String username) {
        BulkWaterPurchase purchase = bulkWaterPurchaseRepository.findById(purchaseId)
                .orElseThrow(() -> new IllegalArgumentException("Purchase record not found with ID: " + purchaseId));

        validateApartmentAccess(purchase.getApartment(), username);
        bulkWaterPurchaseRepository.delete(purchase);
    }

    @Transactional(readOnly = true)
    public List<BulkWaterPurchase> getPurchases(Long apartmentId, Long billingCycleId, String username) {
        Apartment apartment = apartmentRepository.findById(apartmentId)
                .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + apartmentId));

        validateApartmentAccess(apartment, username);

        if (billingCycleId != null) {
            return bulkWaterPurchaseRepository.findByApartmentIdAndBillingCycleIdOrderByPurchaseDateDesc(apartmentId, billingCycleId);
        }
        return bulkWaterPurchaseRepository.findByApartmentIdOrderByPurchaseDateDesc(apartmentId);
    }

    @Transactional(readOnly = true)
    public ProcurementSummaryDTO getProcurementSummary(Long apartmentId, Long billingCycleId, String username) {
        Apartment apartment = apartmentRepository.findById(apartmentId)
                .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + apartmentId));

        validateApartmentAccess(apartment, username);

        List<BulkWaterPurchase> purchases = billingCycleId != null
                ? bulkWaterPurchaseRepository.findByApartmentIdAndBillingCycleIdOrderByPurchaseDateDesc(apartmentId, billingCycleId)
                : bulkWaterPurchaseRepository.findByApartmentIdOrderByPurchaseDateDesc(apartmentId);

        double totalVol = 0.0;
        double totalCost = 0.0;
        for (BulkWaterPurchase p : purchases) {
            totalVol += p.getVolumeKl() != null ? p.getVolumeKl() : 0.0;
            totalCost += p.getTotalCost() != null ? p.getTotalCost() : 0.0;
        }

        totalVol = Math.round(totalVol * 100.0) / 100.0;
        totalCost = Math.round(totalCost * 100.0) / 100.0;
        double avgCostPerKl = totalVol > 0 ? Math.round((totalCost / totalVol) * 100.0) / 100.0 : 0.0;

        // Calculate total household metered consumption for comparison
        List<Household> households = householdRepository.findByApartmentId(apartmentId);
        double totalMetered = 0.0;
        for (Household hh : households) {
            List<WaterUsageLog> logs = waterUsageLogRepository.findByHouseholdId(hh.getId());
            for (WaterUsageLog log : logs) {
                totalMetered += log.getConsumption() != null ? log.getConsumption() : 0.0;
            }
        }
        totalMetered = Math.round(totalMetered * 100.0) / 100.0;

        double lossKl = Math.max(0.0, Math.round((totalVol - totalMetered) * 100.0) / 100.0);
        double lossPercent = totalVol > 0 ? Math.round((lossKl / totalVol * 100.0) * 10.0) / 10.0 : 0.0;

        ProcurementSummaryDTO summary = new ProcurementSummaryDTO();
        summary.setTotalVolumeKl(totalVol);
        summary.setTotalCost(totalCost);
        summary.setAverageUnitCostPerKl(avgCostPerKl);
        summary.setTotalPurchasesCount(purchases.size());
        summary.setTotalMeteredConsumptionKl(totalMetered);
        summary.setWaterBalanceLossKl(lossKl);
        summary.setWaterLossPercentage(lossPercent);

        return summary;
    }

    private User validateApartmentAccess(Apartment apartment, String username) {
        if (username == null || username.isBlank()) return null;
        User user = userRepository.findByUsername(username)
                .or(() -> userRepository.findByUsernameIgnoreCase(username))
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElse(null);

        if (user != null && user.getRole() == Role.ADMIN && apartment.getAdmin() != null) {
            if (!apartment.getAdmin().getId().equals(user.getId()) && !"admin".equalsIgnoreCase(user.getUsername())) {
                throw new IllegalArgumentException("You do not have permission to manage purchases for this apartment.");
            }
        }
        return user;
    }
}
