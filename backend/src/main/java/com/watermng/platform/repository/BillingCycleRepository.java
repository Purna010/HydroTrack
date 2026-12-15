package com.watermng.platform.repository;

import com.watermng.platform.model.BillingCycle;
import com.watermng.platform.model.BillingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BillingCycleRepository extends JpaRepository<BillingCycle, Long> {
    List<BillingCycle> findByApartmentId(Long apartmentId);
    List<BillingCycle> findByApartmentIdOrderByStartDateDesc(Long apartmentId);
    List<BillingCycle> findByApartmentIdAndStatus(Long apartmentId, BillingStatus status);
}
