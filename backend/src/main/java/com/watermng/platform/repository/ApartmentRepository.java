package com.watermng.platform.repository;

import com.watermng.platform.model.Apartment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApartmentRepository extends JpaRepository<Apartment, Long> {
    List<Apartment> findByAdminId(Long adminId);
    Optional<Apartment> findByNameIgnoreCaseAndAdminId(String name, Long adminId);
}
