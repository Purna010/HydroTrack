package com.watermng.platform.dto;

import jakarta.validation.constraints.NotBlank;

public class ReviewVerificationRequest {

    @NotBlank(message = "Decision (ACCEPT or REJECT) is required")
    private String decision;

    private String comments;

    public String getDecision() {
        return decision;
    }

    public void setDecision(String decision) {
        this.decision = decision;
    }

    public String getComments() {
        return comments;
    }

    public void setComments(String comments) {
        this.comments = comments;
    }
}
