package com.watermng.platform.service;

import com.watermng.platform.dto.TariffPlanRequest;
import com.watermng.platform.model.Apartment;
import com.watermng.platform.model.Role;
import com.watermng.platform.model.TariffPlan;
import com.watermng.platform.model.User;
import com.watermng.platform.repository.ApartmentRepository;
import com.watermng.platform.repository.TariffPlanRepository;
import com.watermng.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class TariffPlanService {

    @Autowired
    private TariffPlanRepository tariffPlanRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public TariffPlan getTariffForApartment(Long apartmentId, String username) {
        Apartment apartment = apartmentRepository.findById(apartmentId)
                .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + apartmentId));

        validateApartmentAccess(apartment, username);

        return tariffPlanRepository.findFirstByApartmentIdOrderByIdDesc(apartmentId)
                .orElseGet(() -> createDefaultTariff(apartment));
    }

    @Transactional
    public TariffPlan saveOrUpdateTariff(TariffPlanRequest request, String username) {
        Apartment apartment = apartmentRepository.findById(request.getApartmentId())
                .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + request.getApartmentId()));

        validateApartmentAccess(apartment, username);

        Optional<TariffPlan> existingOpt = tariffPlanRepository.findFirstByApartmentIdOrderByIdDesc(apartment.getId());
        TariffPlan tariff;
        if (existingOpt.isPresent()) {
            tariff = existingOpt.get();
        } else {
            tariff = new TariffPlan();
            tariff.setApartment(apartment);
        }

        tariff.setName(request.getName() != null && !request.getName().isBlank() 
                ? request.getName() : "Tiered Water Tariff - " + apartment.getName());
        tariff.setBaseThresholdKl(request.getBaseThresholdKl());
        tariff.setBaseRate(request.getBaseRate());
        tariff.setExcessRate(request.getExcessRate());
        tariff.setFixedMaintenanceCharge(request.getFixedMaintenanceCharge() != null ? request.getFixedMaintenanceCharge() : 50.0);

        return tariffPlanRepository.save(tariff);
    }

    private TariffPlan createDefaultTariff(Apartment apartment) {
        TariffPlan defaultPlan = new TariffPlan();
        defaultPlan.setApartment(apartment);
        defaultPlan.setName("Standard Tiered Tariff - " + apartment.getName());
        defaultPlan.setBaseThresholdKl(10.0); // 10 kL base slab
        defaultPlan.setBaseRate(20.0);       // ₹20/kL base
        defaultPlan.setExcessRate(35.0);     // ₹35/kL beyond 10 kL
        defaultPlan.setFixedMaintenanceCharge(50.0); // ₹50 fixed charge
        return tariffPlanRepository.save(defaultPlan);
    }

    private void validateApartmentAccess(Apartment apartment, String username) {
        if (username == null || username.isBlank()) return;
        User user = userRepository.findByUsername(username)
                .or(() -> userRepository.findByUsernameIgnoreCase(username))
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElse(null);

        if (user != null && user.getRole() == Role.ADMIN && apartment.getAdmin() != null) {
            if (!apartment.getAdmin().getId().equals(user.getId()) && !"admin".equalsIgnoreCase(user.getUsername())) {
                throw new IllegalArgumentException("You do not have permission to manage tariffs for this apartment.");
            }
        }
    }
}
