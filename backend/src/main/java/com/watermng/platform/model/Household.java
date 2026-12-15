package com.watermng.platform.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "households", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"apartment_id", "flat_number"})
})
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Household {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "apartment_id", nullable = false)
    private Apartment apartment;

    @Column(name = "flat_number", nullable = false, length = 50)
    private String flatNumber;

    @Column(name = "flat_size_sqft", nullable = false)
    private Double flatSizeSqft;

    @Column(name = "occupancy_count")
    private Integer occupancyCount = 0;

    @Column(name = "meter_number", unique = true, length = 100)
    private String meterNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "meter_status")
    private MeterStatus meterStatus = MeterStatus.ACTIVE;

    @Column(name = "initial_meter_reading")
    private Double initialMeterReading = 0.0;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Transient
    private String residentName;

    @Transient
    private String residentUsername;

    @Transient
    private String residentEmail;

    @Transient
    private String residentStatus;

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Apartment getApartment() {
        return apartment;
    }

    public void setApartment(Apartment apartment) {
        this.apartment = apartment;
    }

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

    public String getMeterNumber() {
        return meterNumber;
    }

    public void setMeterNumber(String meterNumber) {
        this.meterNumber = meterNumber;
    }

    public MeterStatus getMeterStatus() {
        return meterStatus;
    }

    public void setMeterStatus(MeterStatus meterStatus) {
        this.meterStatus = meterStatus;
    }

    public Double getInitialMeterReading() {
        return initialMeterReading;
    }

    public void setInitialMeterReading(Double initialMeterReading) {
        this.initialMeterReading = initialMeterReading;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getResidentName() {
        return residentName;
    }

    public void setResidentName(String residentName) {
        this.residentName = residentName;
    }

    public String getResidentUsername() {
        return residentUsername;
    }

    public void setResidentUsername(String residentUsername) {
        this.residentUsername = residentUsername;
    }

    public String getResidentEmail() {
        return residentEmail;
    }

    public void setResidentEmail(String residentEmail) {
        this.residentEmail = residentEmail;
    }

    public String getResidentStatus() {
        return residentStatus;
    }

    public void setResidentStatus(String residentStatus) {
        this.residentStatus = residentStatus;
    }
}
