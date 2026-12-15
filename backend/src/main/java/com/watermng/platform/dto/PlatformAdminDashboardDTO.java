package com.watermng.platform.dto;

import java.util.ArrayList;
import java.util.List;

public class PlatformAdminDashboardDTO {

    private long totalApartments = 0;
    private long totalCommunityAdmins = 0;
    private long totalHouseholds = 0;
    private long totalActiveMeters = 0;
    private double totalWaterPurchasedKl = 0.0;
    private double totalWaterBilledKl = 0.0;
    private double totalRevenueBilled = 0.0;
    private double totalRevenueCollected = 0.0;
    private int collectionRate = 0;
    private double overallDistributionLossKl = 0.0;
    private int overallDistributionLossPercent = 0;
    private long activeLeakAlertsCount = 0;

    private List<CommunitySummaryDTO> communitySummaries = new ArrayList<>();

    public PlatformAdminDashboardDTO() {}

    public long getTotalApartments() {
        return totalApartments;
    }

    public void setTotalApartments(long totalApartments) {
        this.totalApartments = totalApartments;
    }

    public long getTotalCommunityAdmins() {
        return totalCommunityAdmins;
    }

    public void setTotalCommunityAdmins(long totalCommunityAdmins) {
        this.totalCommunityAdmins = totalCommunityAdmins;
    }

    public long getTotalHouseholds() {
        return totalHouseholds;
    }

    public void setTotalHouseholds(long totalHouseholds) {
        this.totalHouseholds = totalHouseholds;
    }

    public long getTotalActiveMeters() {
        return totalActiveMeters;
    }

    public void setTotalActiveMeters(long totalActiveMeters) {
        this.totalActiveMeters = totalActiveMeters;
    }

    public double getTotalWaterPurchasedKl() {
        return totalWaterPurchasedKl;
    }

    public void setTotalWaterPurchasedKl(double totalWaterPurchasedKl) {
        this.totalWaterPurchasedKl = totalWaterPurchasedKl;
    }

    public double getTotalWaterBilledKl() {
        return totalWaterBilledKl;
    }

    public void setTotalWaterBilledKl(double totalWaterBilledKl) {
        this.totalWaterBilledKl = totalWaterBilledKl;
    }

    public double getTotalRevenueBilled() {
        return totalRevenueBilled;
    }

    public void setTotalRevenueBilled(double totalRevenueBilled) {
        this.totalRevenueBilled = totalRevenueBilled;
    }

    public double getTotalRevenueCollected() {
        return totalRevenueCollected;
    }

    public void setTotalRevenueCollected(double totalRevenueCollected) {
        this.totalRevenueCollected = totalRevenueCollected;
    }

    public int getCollectionRate() {
        return collectionRate;
    }

    public void setCollectionRate(int collectionRate) {
        this.collectionRate = collectionRate;
    }

    public double getOverallDistributionLossKl() {
        return overallDistributionLossKl;
    }

    public void setOverallDistributionLossKl(double overallDistributionLossKl) {
        this.overallDistributionLossKl = overallDistributionLossKl;
    }

    public int getOverallDistributionLossPercent() {
        return overallDistributionLossPercent;
    }

    public void setOverallDistributionLossPercent(int overallDistributionLossPercent) {
        this.overallDistributionLossPercent = overallDistributionLossPercent;
    }

    public long getActiveLeakAlertsCount() {
        return activeLeakAlertsCount;
    }

    public void setActiveLeakAlertsCount(long activeLeakAlertsCount) {
        this.activeLeakAlertsCount = activeLeakAlertsCount;
    }

    public List<CommunitySummaryDTO> getCommunitySummaries() {
        return communitySummaries;
    }

    public void setCommunitySummaries(List<CommunitySummaryDTO> communitySummaries) {
        this.communitySummaries = communitySummaries;
    }

    public static class CommunitySummaryDTO {
        private Long apartmentId;
        private String apartmentName;
        private String apartmentAddress;
        private String adminUsername;
        private String adminFullName;
        private String adminEmail;
        private String adminStatus;
        private Integer totalFlats = 0;
        private Integer onboardedFlats = 0;
        private Integer activeMeters = 0;
        private Double billedVolumeKl = 0.0;
        private Double billedRevenue = 0.0;
        private Double collectedRevenue = 0.0;
        private Integer collectionRate = 0;
        private Long leakAlertsCount = 0L;

        public CommunitySummaryDTO() {}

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

        public String getAdminUsername() {
            return adminUsername;
        }

        public void setAdminUsername(String adminUsername) {
            this.adminUsername = adminUsername;
        }

        public String getAdminFullName() {
            return adminFullName;
        }

        public void setAdminFullName(String adminFullName) {
            this.adminFullName = adminFullName;
        }

        public String getAdminEmail() {
            return adminEmail;
        }

        public void setAdminEmail(String adminEmail) {
            this.adminEmail = adminEmail;
        }

        public String getAdminStatus() {
            return adminStatus;
        }

        public void setAdminStatus(String adminStatus) {
            this.adminStatus = adminStatus;
        }

        public Integer getTotalFlats() {
            return totalFlats;
        }

        public void setTotalFlats(Integer totalFlats) {
            this.totalFlats = totalFlats;
        }

        public Integer getOnboardedFlats() {
            return onboardedFlats;
        }

        public void setOnboardedFlats(Integer onboardedFlats) {
            this.onboardedFlats = onboardedFlats;
        }

        public Integer getActiveMeters() {
            return activeMeters;
        }

        public void setActiveMeters(Integer activeMeters) {
            this.activeMeters = activeMeters;
        }

        public Double getBilledVolumeKl() {
            return billedVolumeKl;
        }

        public void setBilledVolumeKl(Double billedVolumeKl) {
            this.billedVolumeKl = billedVolumeKl;
        }

        public Double getBilledRevenue() {
            return billedRevenue;
        }

        public void setBilledRevenue(Double billedRevenue) {
            this.billedRevenue = billedRevenue;
        }

        public Double getCollectedRevenue() {
            return collectedRevenue;
        }

        public void setCollectedRevenue(Double collectedRevenue) {
            this.collectedRevenue = collectedRevenue;
        }

        public Integer getCollectionRate() {
            return collectionRate;
        }

        public void setCollectionRate(Integer collectionRate) {
            this.collectionRate = collectionRate;
        }

        public Long getLeakAlertsCount() {
            return leakAlertsCount;
        }

        public void setLeakAlertsCount(Long leakAlertsCount) {
            this.leakAlertsCount = leakAlertsCount;
        }
    }
}
