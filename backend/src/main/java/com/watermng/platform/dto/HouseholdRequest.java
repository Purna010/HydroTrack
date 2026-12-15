package com.watermng.platform.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class HouseholdRequest {

    @NotBlank(message = "Flat number is required")
    private String flatNumber;

    @NotNull(message = "Flat size in sqft is required")
    @Min(value = 100, message = "Flat size must be at least 100 sqft")
    private Double flatSizeSqft;

    @NotNull(message = "Occupancy count is required")
    @Min(value = 0, message = "Occupancy count cannot be negative")
    private Integer occupancyCount;

    // Getters and Setters

    public String getFlatNumber() {
        return flatNumber;
    }

    public void setFlatNumber(String flatNumber) {
        this.flatNumber = flatNumber;
    }

    public Double getFlatSizeSqft() {
        return flatSizeSqft;
    }

    public void setFlatSizeSqft(Double flatSizeSqft) {
        this.flatSizeSqft = flatSizeSqft;
    }

    public Integer getOccupancyCount() {
        return occupancyCount;
    }

    public void setOccupancyCount(Integer occupancyCount) {
        this.occupancyCount = occupancyCount;
    }
}
