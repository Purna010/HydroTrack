package com.watermng.platform.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "alert_settings")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class AlertSetting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "apartment_id", nullable = false, unique = true)
    private Apartment apartment;

    @Column(name = "daily_threshold_kl", nullable = false)
    private Double dailyThresholdKl = 1.5; // 1,500 L/day normal flat threshold

    @Column(name = "sigma_multiplier", nullable = false)
    private Double sigmaMultiplier = 2.0; // 2-sigma standard deviation outlier threshold

    @Column(name = "email_notifications_enabled", nullable = false)
    private Boolean emailNotificationsEnabled = true;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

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

    public Double getDailyThresholdKl() {
        return dailyThresholdKl;
    }

    public void setDailyThresholdKl(Double dailyThresholdKl) {
        this.dailyThresholdKl = dailyThresholdKl;
    }

    public Double getSigmaMultiplier() {
        return sigmaMultiplier;
    }

    public void setSigmaMultiplier(Double sigmaMultiplier) {
        this.sigmaMultiplier = sigmaMultiplier;
    }

    public Boolean getEmailNotificationsEnabled() {
        return emailNotificationsEnabled;
    }

    public void setEmailNotificationsEnabled(Boolean emailNotificationsEnabled) {
        this.emailNotificationsEnabled = emailNotificationsEnabled;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
