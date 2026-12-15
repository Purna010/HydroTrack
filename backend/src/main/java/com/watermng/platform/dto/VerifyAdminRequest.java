package com.watermng.platform.dto;

import jakarta.validation.constraints.NotBlank;

public class VerifyAdminRequest {

    private String username;

    private String email;

    @NotBlank(message = "Verification code is required")
    private String code;

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}
