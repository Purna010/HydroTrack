package com.watermng.platform.service;

import com.watermng.platform.dto.OnboardResidentRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

@Service
public class AdminOnboardingService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Transactional
    public User onboardResident(OnboardResidentRequest request, String adminUsername) {
        User adminUser = userRepository.findByUsername(adminUsername)
            .or(() -> userRepository.findByUsernameIgnoreCase(adminUsername))
            .or(() -> userRepository.findByEmailIgnoreCase(adminUsername))
            .orElseThrow(() -> new IllegalArgumentException("Admin user not found: " + adminUsername));

        if (adminUser.getRole() == Role.ADMIN && !"ACTIVE".equalsIgnoreCase(adminUser.getStatus())) {
            throw new IllegalArgumentException("Account verification required. Please verify your community admin account before onboarding residents.");
        }

        String name = request.getName().trim();

        String aptName = request.getApartmentName().trim();
        Apartment apartment = apartmentRepository.findByNameIgnoreCaseAndAdminId(aptName, adminUser.getId())
                .orElseGet(() -> {
                    Apartment newApt = new Apartment();
                    newApt.setName(aptName);
                    newApt.setAddress("Onboarded by Admin");
                    newApt.setTotalFlats(1);
                    newApt.setAdmin(adminUser);
                    return apartmentRepository.save(newApt);
                });

        String flatNum = request.getFlatNumber().trim();
        Household household = householdRepository.findByApartmentIdAndFlatNumber(apartment.getId(), flatNum)
                .orElseGet(() -> {
                    Household newHouse = new Household();
                    newHouse.setApartment(apartment);
                    newHouse.setFlatNumber(flatNum);
                    newHouse.setFlatSizeSqft(1000.0);
                    newHouse.setOccupancyCount(1);
                    return newHouse;
                });

        if (request.getMeterNumber() != null && !request.getMeterNumber().trim().isEmpty()) {
            household.setMeterNumber(request.getMeterNumber().trim());
        }
        household.setMeterStatus(MeterStatus.ACTIVE);
        if (household.getInitialMeterReading() == null) {
            household.setInitialMeterReading(0.0);
        }
        Household savedHousehold = householdRepository.save(household);

        String emailVal = request.getEmail();
        if (emailVal == null || emailVal.trim().isEmpty()) {
            emailVal = name.toLowerCase().replace(" ", "_") + "@hydrotrack.com";
        }
        final String finalEmail = emailVal;

        Optional<User> existingUserOpt = userRepository.findByUsername(name)
            .or(() -> userRepository.findByUsernameIgnoreCase(name))
            .or(() -> userRepository.findByEmailIgnoreCase(finalEmail));

        User resident;
        if (existingUserOpt.isPresent()) {
            resident = existingUserOpt.get();
            resident.setHousehold(savedHousehold);
            if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
                resident.setPassword(passwordEncoder.encode(request.getPassword()));
            }
            if (resident.getFullName() == null || resident.getFullName().trim().isEmpty()) {
                resident.setFullName(name);
            }
        } else {
            resident = new User();
            resident.setUsername(name);
            resident.setFullName(name);
            resident.setPassword(passwordEncoder.encode(request.getPassword()));
            resident.setEmail(finalEmail);
            resident.setRole(Role.RESIDENT);
            resident.setHousehold(savedHousehold);
        }

        return userRepository.save(resident);
    }

    @Transactional
    public User onboardResident(OnboardResidentRequest request) {
        String defaultAdmin = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.ADMIN)
                .map(User::getUsername)
                .findFirst()
                .orElse("admin");
        return onboardResident(request, defaultAdmin);
    }
}
