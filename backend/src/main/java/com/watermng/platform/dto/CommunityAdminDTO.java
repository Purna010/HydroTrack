package com.watermng.platform.dto;

import java.time.LocalDateTime;

public class CommunityAdminDTO {

    private Long id;
    private String username;
    private String fullName;
    private String email;
    private String role;
    private String status;
    private LocalDateTime createdAt;

    private Long apartmentId;
    private String apartmentName;
    private String apartmentAddress;
    private Integer totalFlats;

    private Integer householdCount = 0;
    private Integer activeMeterCount = 0;
    private Double totalConsumptionKl = 0.0;
    private Double totalRevenueBilled = 0.0;
    private Double totalRevenueCollected = 0.0;

    private String govtIdType;
    private String govtIdNumber;
    private String govtIdDocument;

    private String houseBondType;
    private String houseBondNumber;
    private String houseBondDocument;

    private String communityName;
    private String communityAddress;
    private String verificationRemarks;
    private String adminReviewComments;

    private LocalDateTime verifiedAt;
    private LocalDateTime reviewedAt;
    private String reviewedBy;

    public CommunityAdminDTO() {}

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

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

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Long getApartmentId() {
        return apartmentId;
    }

    public void setApartmentId(Long apartmentId) {
        this.apartmentId = apartmentId;
    }

    public String getApartmentName() {
        return apartmentName;
    }

    public void setApartmentName(String apartmentName) {
        this.apartmentName = apartmentName;
    }

    public String getApartmentAddress() {
        return apartmentAddress;
    }

    public void setApartmentAddress(String apartmentAddress) {
        this.apartmentAddress = apartmentAddress;
    }

    public Integer getTotalFlats() {
        return totalFlats;
    }

    public void setTotalFlats(Integer totalFlats) {
        this.totalFlats = totalFlats;
    }

    public Integer getHouseholdCount() {
        return householdCount;
    }

    public void setHouseholdCount(Integer householdCount) {
        this.householdCount = householdCount;
    }

    public Integer getActiveMeterCount() {
        return activeMeterCount;
    }

    public void setActiveMeterCount(Integer activeMeterCount) {
        this.activeMeterCount = activeMeterCount;
    }

    public Double getTotalConsumptionKl() {
        return totalConsumptionKl;
    }

    public void setTotalConsumptionKl(Double totalConsumptionKl) {
        this.totalConsumptionKl = totalConsumptionKl;
    }

    public Double getTotalRevenueBilled() {
        return totalRevenueBilled;
    }

    public void setTotalRevenueBilled(Double totalRevenueBilled) {
        this.totalRevenueBilled = totalRevenueBilled;
    }

    public Double getTotalRevenueCollected() {
        return totalRevenueCollected;
    }

    public void setTotalRevenueCollected(Double totalRevenueCollected) {
        this.totalRevenueCollected = totalRevenueCollected;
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

    public String getVerificationRemarks() {
        return verificationRemarks;
    }

    public void setVerificationRemarks(String verificationRemarks) {
        this.verificationRemarks = verificationRemarks;
    }

    public String getAdminReviewComments() {
        return adminReviewComments;
    }

    public void setAdminReviewComments(String adminReviewComments) {
        this.adminReviewComments = adminReviewComments;
    }

    public LocalDateTime getVerifiedAt() {
        return verifiedAt;
    }

    public void setVerifiedAt(LocalDateTime verifiedAt) {
        this.verifiedAt = verifiedAt;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public String getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(String reviewedBy) {
        this.reviewedBy = reviewedBy;
    }
}
