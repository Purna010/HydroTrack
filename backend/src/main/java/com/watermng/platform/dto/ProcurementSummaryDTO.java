package com.watermng.platform.dto;

public class ProcurementSummaryDTO {

    private Double totalVolumeKl = 0.0;
    private Double totalCost = 0.0;
    private Double averageUnitCostPerKl = 0.0;
    private Integer totalPurchasesCount = 0;
    private Double totalMeteredConsumptionKl = 0.0;
    private Double waterBalanceLossKl = 0.0;
    private Double waterLossPercentage = 0.0;

    // Getters and Setters

    public Double getTotalVolumeKl() {
        return totalVolumeKl;
    }

    public void setTotalVolumeKl(Double totalVolumeKl) {
        this.totalVolumeKl = totalVolumeKl;
    }

    public Double getTotalCost() {
        return totalCost;
    }

    public void setTotalCost(Double totalCost) {
        this.totalCost = totalCost;
    }

    public Double getAverageUnitCostPerKl() {
        return averageUnitCostPerKl;
    }

    public void setAverageUnitCostPerKl(Double averageUnitCostPerKl) {
        this.averageUnitCostPerKl = averageUnitCostPerKl;
    }

    public Integer getTotalPurchasesCount() {
        return totalPurchasesCount;
    }

    public void setTotalPurchasesCount(Integer totalPurchasesCount) {
        this.totalPurchasesCount = totalPurchasesCount;
    }

    public Double getTotalMeteredConsumptionKl() {
        return totalMeteredConsumptionKl;
    }

    public void setTotalMeteredConsumptionKl(Double totalMeteredConsumptionKl) {
        this.totalMeteredConsumptionKl = totalMeteredConsumptionKl;
    }

    public Double getWaterBalanceLossKl() {
        return waterBalanceLossKl;
    }

    public void setWaterBalanceLossKl(Double waterBalanceLossKl) {
        this.waterBalanceLossKl = waterBalanceLossKl;
    }

    public Double getWaterLossPercentage() {
        return waterLossPercentage;
    }

    public void setWaterLossPercentage(Double waterLossPercentage) {
        this.waterLossPercentage = waterLossPercentage;
    }
}
