package com.watermng.platform.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public class GenerateBillRequest {

    @NotNull(message = "Apartment ID is required")
    private Long apartmentId;

    private Long billingCycleId;

    @PositiveOrZero(message = "Rate per kL must be zero or positive")
    private Double ratePerKl = 25.0;

    @PositiveOrZero(message = "Fixed charges must be zero or positive")
    private Double fixedCharges = 50.0;

    private Integer dueDays = 15;

    private String calculationMode = "TIERED_TARIFF"; // TIERED_TARIFF or PROPORTIONAL_DISTRIBUTION

    private Double totalOperatingCost; // Total cost to apportion proportionally

    private Double sharedAreaCost = 0.0; // Common area cost pool

    // Getters and Setters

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

    public Double getRatePerKl() {
        return ratePerKl != null ? ratePerKl : 25.0;
    }

    public void setRatePerKl(Double ratePerKl) {
        this.ratePerKl = ratePerKl;
    }

    public Double getFixedCharges() {
        return fixedCharges != null ? fixedCharges : 50.0;
    }

    public void setFixedCharges(Double fixedCharges) {
        this.fixedCharges = fixedCharges;
    }

    public Integer getDueDays() {
        return dueDays != null && dueDays > 0 ? dueDays : 15;
    }

    public void setDueDays(Integer dueDays) {
        this.dueDays = dueDays;
    }

    public String getCalculationMode() {
        return calculationMode != null ? calculationMode : "TIERED_TARIFF";
    }

    public void setCalculationMode(String calculationMode) {
        this.calculationMode = calculationMode;
    }

    public Double getTotalOperatingCost() {
        return totalOperatingCost;
    }

    public void setTotalOperatingCost(Double totalOperatingCost) {
        this.totalOperatingCost = totalOperatingCost;
    }

    public Double getSharedAreaCost() {
        return sharedAreaCost != null ? sharedAreaCost : 0.0;
    }

    public void setSharedAreaCost(Double sharedAreaCost) {
        this.sharedAreaCost = sharedAreaCost;
    }
}
