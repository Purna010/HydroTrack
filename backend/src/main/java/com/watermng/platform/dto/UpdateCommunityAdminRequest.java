package com.watermng.platform.dto;

import jakarta.validation.constraints.Email;

public class UpdateCommunityAdminRequest {

    private String fullName;

    @Email(message = "Invalid email format")
    private String email;

    private String password;

    private Long apartmentId;

    private String status; // ACTIVE, SUSPENDED, INACTIVE

    public UpdateCommunityAdminRequest() {}

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public Long getApartmentId() {
        return apartmentId;
    }

    public void setApartmentId(Long apartmentId) {
        this.apartmentId = apartmentId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
