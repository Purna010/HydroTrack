package com.watermng.platform.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class MeterConfigRequest {

    @NotBlank(message = "Meter number is required")
    private String meterNumber;

    @NotBlank(message = "Meter status is required")
    private String meterStatus; // "ACTIVE", "INACTIVE", "FAULTY"

    @NotNull(message = "Initial meter reading is required")
    @Min(value = 0, message = "Initial meter reading cannot be negative")
    private Double initialMeterReading;

    // Getters and Setters

    public String getMeterNumber() {
        return meterNumber;
    }

    public void setMeterNumber(String meterNumber) {
        this.meterNumber = meterNumber;
    }

    public String getMeterStatus() {
        return meterStatus;
    }

    public void setMeterStatus(String meterStatus) {
        this.meterStatus = meterStatus;
    }

    public Double getInitialMeterReading() {
        return initialMeterReading;
    }

    public void setInitialMeterReading(Double initialMeterReading) {
        this.initialMeterReading = initialMeterReading;
    }
}
