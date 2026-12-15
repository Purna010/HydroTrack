package com.watermng.platform.repository;

import com.watermng.platform.model.WaterUsageLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface WaterUsageLogRepository extends JpaRepository<WaterUsageLog, Long> {
    List<WaterUsageLog> findByHouseholdId(Long householdId);
    Optional<WaterUsageLog> findByHouseholdIdAndReadingDate(Long householdId, LocalDate readingDate);
    Optional<WaterUsageLog> findFirstByHouseholdIdOrderByReadingDateDesc(Long householdId);
}
