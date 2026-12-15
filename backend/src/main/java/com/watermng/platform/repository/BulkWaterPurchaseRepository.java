package com.watermng.platform.repository;

import com.watermng.platform.model.BulkWaterPurchase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BulkWaterPurchaseRepository extends JpaRepository<BulkWaterPurchase, Long> {

    List<BulkWaterPurchase> findByApartmentIdOrderByPurchaseDateDesc(Long apartmentId);

    List<BulkWaterPurchase> findByApartmentIdAndBillingCycleIdOrderByPurchaseDateDesc(Long apartmentId, Long billingCycleId);

    @Query("SELECT COALESCE(SUM(b.volumeKl), 0.0) FROM BulkWaterPurchase b WHERE b.apartment.id = :apartmentId")
    Double sumVolumeByApartmentId(@Param("apartmentId") Long apartmentId);

    @Query("SELECT COALESCE(SUM(b.totalCost), 0.0) FROM BulkWaterPurchase b WHERE b.apartment.id = :apartmentId")
    Double sumCostByApartmentId(@Param("apartmentId") Long apartmentId);

    @Query("SELECT COALESCE(SUM(b.volumeKl), 0.0) FROM BulkWaterPurchase b WHERE b.apartment.id = :apartmentId AND b.billingCycle.id = :cycleId")
    Double sumVolumeByApartmentIdAndBillingCycleId(@Param("apartmentId") Long apartmentId, @Param("cycleId") Long cycleId);

    @Query("SELECT COALESCE(SUM(b.totalCost), 0.0) FROM BulkWaterPurchase b WHERE b.apartment.id = :apartmentId AND b.billingCycle.id = :cycleId")
    Double sumCostByApartmentIdAndBillingCycleId(@Param("apartmentId") Long apartmentId, @Param("cycleId") Long cycleId);
}
