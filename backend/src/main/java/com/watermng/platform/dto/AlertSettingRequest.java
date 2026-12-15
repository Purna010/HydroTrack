package com.watermng.platform.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class AlertSettingRequest {

    @NotNull(message = "Daily threshold is required")
    @Positive(message = "Daily threshold must be positive")
    private Double dailyThresholdKl = 1.5;

    @NotNull(message = "Sigma multiplier is required")
    @Positive(message = "Sigma multiplier must be positive")
    private Double sigmaMultiplier = 2.0;

    private Boolean emailNotificationsEnabled = true;

    // Getters and Setters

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
}
