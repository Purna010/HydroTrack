package com.watermng.platform.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "tariff_plans")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class TariffPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "apartment_id", nullable = false)
    private Apartment apartment;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "base_rate", nullable = false)
    private Double baseRate;

    @Column(name = "base_threshold_kl", nullable = false)
    private Double baseThresholdKl;

    @Column(name = "excess_rate", nullable = false)
    private Double excessRate;

    @Column(name = "fixed_maintenance_charge")
    private Double fixedMaintenanceCharge = 50.0;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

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

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Double getBaseRate() {
        return baseRate;
    }

    public void setBaseRate(Double baseRate) {
        this.baseRate = baseRate;
    }

    public Double getBaseThresholdKl() {
        return baseThresholdKl;
    }

    public void setBaseThresholdKl(Double baseThresholdKl) {
        this.baseThresholdKl = baseThresholdKl;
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

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
