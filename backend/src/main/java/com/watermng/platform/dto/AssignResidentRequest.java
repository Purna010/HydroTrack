package com.watermng.platform.dto;

import jakarta.validation.constraints.NotBlank;

public class AssignResidentRequest {

    @NotBlank(message = "Resident username is required")
    private String residentUsername;

    // Getters and Setters

    public String getResidentUsername() {
        return residentUsername;
    }

    public void setResidentUsername(String residentUsername) {
        this.residentUsername = residentUsername;
    }
}
