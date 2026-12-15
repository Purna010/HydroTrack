package com.watermng.platform.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "bills", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"household_id", "billing_cycle_id"})
})
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Bill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "household_id", nullable = false)
    private Household household;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "billing_cycle_id", nullable = false)
    private BillingCycle billingCycle;

    @Column(name = "invoice_number", unique = true, nullable = false, length = 100)
    private String invoiceNumber;

    @Column(name = "previous_reading", nullable = false)
    private Double previousReading = 0.0;

    @Column(name = "current_reading", nullable = false)
    private Double currentReading = 0.0;

    @Column(name = "total_consumption_kl", nullable = false)
    private Double totalConsumptionKl = 0.0;

    @Column(name = "rate_per_kl", nullable = false)
    private Double ratePerKl = 25.0;

    @Column(name = "base_consumption_kl")
    private Double baseConsumptionKl = 0.0;

    @Column(name = "excess_consumption_kl")
    private Double excessConsumptionKl = 0.0;

    @Column(name = "base_rate_per_kl")
    private Double baseRatePerKl = 20.0;

    @Column(name = "excess_rate_per_kl")
    private Double excessRatePerKl = 35.0;

    @Column(name = "base_charges")
    private Double baseCharges = 0.0;

    @Column(name = "excess_charges")
    private Double excessCharges = 0.0;

    @Column(name = "water_charges", nullable = false)
    private Double waterCharges = 0.0;

    @Column(name = "fixed_charges", nullable = false)
    private Double fixedCharges = 0.0;

    @Column(name = "shared_area_allocation")
    private Double sharedAreaAllocation = 0.0;

    @Column(name = "adjustments")
    private Double adjustments = 0.0;

    @Column(name = "distribution_method", length = 50)
    private String distributionMethod = "TIERED_TARIFF";

    @Column(name = "total_amount", nullable = false)
    private Double totalAmount = 0.0;

    @Column(name = "bill_date", nullable = false)
    private LocalDate billDate = LocalDate.now();

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    private PaymentStatus status = PaymentStatus.UNPAID;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "payment_method", length = 100)
    private String paymentMethod;

    @Column(name = "notes", length = 500)
    private String notes;

    @Column(name = "verified_by_admin")
    private Boolean verifiedByAdmin = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "generated_by")
    @JsonIgnoreProperties({"password", "household", "hibernateLazyInitializer", "handler"})
    private User generatedBy;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Transient
    private String residentName;

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Household getHousehold() {
        return household;
    }

    public void setHousehold(Household household) {
        this.household = household;
    }

    public BillingCycle getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(BillingCycle billingCycle) {
        this.billingCycle = billingCycle;
    }

    public String getInvoiceNumber() {
        return invoiceNumber;
    }

    public void setInvoiceNumber(String invoiceNumber) {
        this.invoiceNumber = invoiceNumber;
    }

    public Double getPreviousReading() {
        return previousReading;
    }

    public void setPreviousReading(Double previousReading) {
        this.previousReading = previousReading;
    }

    public Double getCurrentReading() {
        return currentReading;
    }

    public void setCurrentReading(Double currentReading) {
        this.currentReading = currentReading;
    }

    public Double getTotalConsumptionKl() {
        return totalConsumptionKl;
    }

    public void setTotalConsumptionKl(Double totalConsumptionKl) {
        this.totalConsumptionKl = totalConsumptionKl;
    }

    public Double getRatePerKl() {
        return ratePerKl;
    }

    public void setRatePerKl(Double ratePerKl) {
        this.ratePerKl = ratePerKl;
    }

    public Double getBaseConsumptionKl() {
        return baseConsumptionKl;
    }

    public void setBaseConsumptionKl(Double baseConsumptionKl) {
        this.baseConsumptionKl = baseConsumptionKl;
    }

    public Double getExcessConsumptionKl() {
        return excessConsumptionKl;
    }

    public void setExcessConsumptionKl(Double excessConsumptionKl) {
        this.excessConsumptionKl = excessConsumptionKl;
    }

    public Double getBaseRatePerKl() {
        return baseRatePerKl;
    }

    public void setBaseRatePerKl(Double baseRatePerKl) {
        this.baseRatePerKl = baseRatePerKl;
    }

    public Double getExcessRatePerKl() {
        return excessRatePerKl;
    }

    public void setExcessRatePerKl(Double excessRatePerKl) {
        this.excessRatePerKl = excessRatePerKl;
    }

    public Double getBaseCharges() {
        return baseCharges;
    }

    public void setBaseCharges(Double baseCharges) {
        this.baseCharges = baseCharges;
    }

    public Double getExcessCharges() {
        return excessCharges;
    }

    public void setExcessCharges(Double excessCharges) {
        this.excessCharges = excessCharges;
    }

    public Double getWaterCharges() {
        return waterCharges;
    }

    public void setWaterCharges(Double waterCharges) {
        this.waterCharges = waterCharges;
    }

    public Double getFixedCharges() {
        return fixedCharges;
    }

    public void setFixedCharges(Double fixedCharges) {
        this.fixedCharges = fixedCharges;
    }

    public Double getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(Double totalAmount) {
        this.totalAmount = totalAmount;
    }

    public LocalDate getBillDate() {
        return billDate;
    }

    public void setBillDate(LocalDate billDate) {
        this.billDate = billDate;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public void setStatus(PaymentStatus status) {
        this.status = status;
    }

    public LocalDateTime getPaidAt() {
        return paidAt;
    }

    public void setPaidAt(LocalDateTime paidAt) {
        this.paidAt = paidAt;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public User getGeneratedBy() {
        return generatedBy;
    }

    public void setGeneratedBy(User generatedBy) {
        this.generatedBy = generatedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getResidentName() {
        return residentName;
    }

    public void setResidentName(String residentName) {
        this.residentName = residentName;
    }

    public Double getSharedAreaAllocation() {
        return sharedAreaAllocation;
    }

    public void setSharedAreaAllocation(Double sharedAreaAllocation) {
        this.sharedAreaAllocation = sharedAreaAllocation;
    }

    public Double getAdjustments() {
        return adjustments;
    }

    public void setAdjustments(Double adjustments) {
        this.adjustments = adjustments;
    }

    public String getDistributionMethod() {
        return distributionMethod;
    }

    public void setDistributionMethod(String distributionMethod) {
        this.distributionMethod = distributionMethod;
    }

    public Boolean getVerifiedByAdmin() {
        return verifiedByAdmin != null && verifiedByAdmin;
    }

    public void setVerifiedByAdmin(Boolean verifiedByAdmin) {
        this.verifiedByAdmin = verifiedByAdmin;
    }
}
