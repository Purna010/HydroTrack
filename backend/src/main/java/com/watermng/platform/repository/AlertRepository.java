package com.watermng.platform.repository;

import com.watermng.platform.model.Alert;
import com.watermng.platform.model.AlertStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AlertRepository extends JpaRepository<Alert, Long> {
    List<Alert> findByApartmentIdOrderByCreatedAtDesc(Long apartmentId);
    List<Alert> findByApartmentIdAndStatusOrderByCreatedAtDesc(Long apartmentId, AlertStatus status);
    List<Alert> findByHouseholdIdOrderByCreatedAtDesc(Long householdId);
    List<Alert> findByHouseholdIdAndStatusOrderByCreatedAtDesc(Long householdId, AlertStatus status);
    long countByApartmentIdAndStatus(Long apartmentId, AlertStatus status);
}
