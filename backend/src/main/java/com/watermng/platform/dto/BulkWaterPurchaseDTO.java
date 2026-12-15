package com.watermng.platform.dto;

import com.watermng.platform.model.BulkWaterPurchaseSource;
import com.watermng.platform.model.PaymentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

public class BulkWaterPurchaseDTO {

    private Long id;

    @NotNull(message = "Apartment ID is required")
    private Long apartmentId;

    private Long billingCycleId;

    private BulkWaterPurchaseSource sourceType = BulkWaterPurchaseSource.TANKER_DELIVERY;

    @NotBlank(message = "Vendor name is required")
    private String vendorName;

    @NotNull(message = "Purchase date is required")
    private LocalDate purchaseDate;

    @NotNull(message = "Volume in kL is required")
    @Positive(message = "Volume must be greater than 0")
    private Double volumeKl;

    @NotNull(message = "Unit cost per kL is required")
    @Positive(message = "Unit cost must be greater than 0")
    private Double unitCostPerKl;

    private Double totalCost;

    private String challanNumber;

    private PaymentStatus paymentStatus = PaymentStatus.PAID;

    private String paymentMethod = "UPI";

    private String notes;

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getApartmentId() {
        return apartmentId;
    }

    public void setApartmentId(Long apartmentId) {
        this.apartmentId = apartmentId;
    }

    public Long getBillingCycleId() {
        return billingCycleId;
    }

    public void setBillingCycleId(Long billingCycleId) {
        this.billingCycleId = billingCycleId;
    }

    public BulkWaterPurchaseSource getSourceType() {
        return sourceType;
    }

    public void setSourceType(BulkWaterPurchaseSource sourceType) {
        this.sourceType = sourceType;
    }

    public String getVendorName() {
        return vendorName;
    }

    public void setVendorName(String vendorName) {
        this.vendorName = vendorName;
    }

    public LocalDate getPurchaseDate() {
        return purchaseDate;
    }

    public void setPurchaseDate(LocalDate purchaseDate) {
        this.purchaseDate = purchaseDate;
    }

    public Double getVolumeKl() {
        return volumeKl;
    }

    public void setVolumeKl(Double volumeKl) {
        this.volumeKl = volumeKl;
    }

    public Double getUnitCostPerKl() {
        return unitCostPerKl;
    }

    public void setUnitCostPerKl(Double unitCostPerKl) {
        this.unitCostPerKl = unitCostPerKl;
    }

    public Double getTotalCost() {
        return totalCost;
    }

    public void setTotalCost(Double totalCost) {
        this.totalCost = totalCost;
    }

    public String getChallanNumber() {
        return challanNumber;
    }

    public void setChallanNumber(String challanNumber) {
        this.challanNumber = challanNumber;
    }

    public PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(PaymentStatus paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
