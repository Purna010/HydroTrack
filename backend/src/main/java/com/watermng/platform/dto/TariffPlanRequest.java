package com.watermng.platform.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

public class TariffPlanRequest {

    @NotNull(message = "Apartment ID is required")
    private Long apartmentId;

    private String name;

    @NotNull(message = "Base threshold in kL is required")
    @Positive(message = "Base threshold must be greater than 0")
    private Double baseThresholdKl;

    @NotNull(message = "Base rate per kL is required")
    @PositiveOrZero(message = "Base rate must be positive or zero")
    private Double baseRate;

    @NotNull(message = "Excess rate per kL is required")
    @PositiveOrZero(message = "Excess rate must be positive or zero")
    private Double excessRate;

    private Double fixedMaintenanceCharge = 50.0;

    // Getters and Setters

    public Long getApartmentId() {
        return apartmentId;
    }

    public void setApartmentId(Long apartmentId) {
        this.apartmentId = apartmentId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Double getBaseThresholdKl() {
        return baseThresholdKl;
    }

    public void setBaseThresholdKl(Double baseThresholdKl) {
        this.baseThresholdKl = baseThresholdKl;
    }

    public Double getBaseRate() {
        return baseRate;
    }

    public void setBaseRate(Double baseRate) {
        this.baseRate = baseRate;
    }

    public Double getExcessRate() {
        return excessRate;
    }

    public void setExcessRate(Double excessRate) {
        this.excessRate = excessRate;
    }

    public Double getFixedMaintenanceCharge() {
        return fixedMaintenanceCharge;
    }

    public void setFixedMaintenanceCharge(Double fixedMaintenanceCharge) {
        this.fixedMaintenanceCharge = fixedMaintenanceCharge;
    }
}
