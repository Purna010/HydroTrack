package com.watermng.platform.dto;

import jakarta.validation.constraints.NotBlank;

public class SubmitVerificationDocumentsRequest {

    private String username;

    private String email;

    @NotBlank(message = "Government ID type is required")
    private String govtIdType;

    @NotBlank(message = "Government ID number is required")
    private String govtIdNumber;

    @NotBlank(message = "Government ID document is required")
    private String govtIdDocument;

    @NotBlank(message = "House bond or certificate type is required")
    private String houseBondType;

    @NotBlank(message = "House bond or certificate number is required")
    private String houseBondNumber;

    @NotBlank(message = "House bond or certificate document is required")
    private String houseBondDocument;

    private String communityName;

    private String communityAddress;

    private String remarks;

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

    public String getGovtIdType() {
        return govtIdType;
    }

    public void setGovtIdType(String govtIdType) {
        this.govtIdType = govtIdType;
    }

    public String getGovtIdNumber() {
        return govtIdNumber;
    }

    public void setGovtIdNumber(String govtIdNumber) {
        this.govtIdNumber = govtIdNumber;
    }

    public String getGovtIdDocument() {
        return govtIdDocument;
    }

    public void setGovtIdDocument(String govtIdDocument) {
        this.govtIdDocument = govtIdDocument;
    }

    public String getHouseBondType() {
        return houseBondType;
    }

    public void setHouseBondType(String houseBondType) {
        this.houseBondType = houseBondType;
    }

    public String getHouseBondNumber() {
        return houseBondNumber;
    }

    public void setHouseBondNumber(String houseBondNumber) {
        this.houseBondNumber = houseBondNumber;
    }

    public String getHouseBondDocument() {
        return houseBondDocument;
    }

    public void setHouseBondDocument(String houseBondDocument) {
        this.houseBondDocument = houseBondDocument;
    }

    public String getCommunityName() {
        return communityName;
    }

    public void setCommunityName(String communityName) {
        this.communityName = communityName;
    }

    public String getCommunityAddress() {
        return communityAddress;
    }

    public void setCommunityAddress(String communityAddress) {
        this.communityAddress = communityAddress;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
