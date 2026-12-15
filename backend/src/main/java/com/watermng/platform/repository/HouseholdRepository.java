package com.watermng.platform.repository;

import com.watermng.platform.model.Household;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface HouseholdRepository extends JpaRepository<Household, Long> {
    List<Household> findByApartmentId(Long apartmentId);
    Optional<Household> findByApartmentIdAndFlatNumber(Long apartmentId, String flatNumber);
    boolean existsByMeterNumber(String meterNumber);
}
