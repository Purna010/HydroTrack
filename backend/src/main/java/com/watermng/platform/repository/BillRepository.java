package com.watermng.platform.repository;

import com.watermng.platform.model.Bill;
import com.watermng.platform.model.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

@Repository
public interface BillRepository extends JpaRepository<Bill, Long> {

    List<Bill> findByHouseholdApartmentId(Long apartmentId);
    List<Bill> findByHouseholdApartmentIdOrderByIdAsc(Long apartmentId);

    List<Bill> findByHouseholdApartmentIdAndBillingCycleId(Long apartmentId, Long billingCycleId);
    List<Bill> findByHouseholdApartmentIdAndBillingCycleIdOrderByIdAsc(Long apartmentId, Long billingCycleId);
    List<Bill> findByBillingCycleId(Long billingCycleId);

    List<Bill> findByHouseholdApartmentIdAndStatus(Long apartmentId, PaymentStatus status);
    List<Bill> findByHouseholdApartmentIdAndStatusOrderByIdAsc(Long apartmentId, PaymentStatus status);

    List<Bill> findByHouseholdApartmentIdAndBillingCycleIdAndStatus(Long apartmentId, Long billingCycleId, PaymentStatus status);
    List<Bill> findByHouseholdApartmentIdAndBillingCycleIdAndStatusOrderByIdAsc(Long apartmentId, Long billingCycleId, PaymentStatus status);

    @Query("SELECT b FROM Bill b WHERE b.household.id = :householdId ORDER BY b.id DESC")
    List<Bill> findBillsByHouseholdId(@Param("householdId") Long householdId);

    List<Bill> findByHouseholdIdOrderByBillDateDesc(Long householdId);

    Optional<Bill> findByHouseholdIdAndBillingCycleId(Long householdId, Long billingCycleId);

    Optional<Bill> findByInvoiceNumber(String invoiceNumber);
}
