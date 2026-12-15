package com.watermng.platform.service;

import com.watermng.platform.dto.AssignResidentRequest;
import com.watermng.platform.dto.HouseholdRequest;
import com.watermng.platform.dto.MeterConfigRequest;
import com.watermng.platform.model.Apartment;
import com.watermng.platform.model.Household;
import com.watermng.platform.model.MeterStatus;
import com.watermng.platform.model.Role;
import com.watermng.platform.model.User;
import com.watermng.platform.repository.ApartmentRepository;
import com.watermng.platform.repository.HouseholdRepository;
import com.watermng.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;

@Service
public class HouseholdService {

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public Household createHousehold(Long apartmentId, HouseholdRequest request) {
        Apartment apartment = apartmentRepository.findById(apartmentId)
            .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + apartmentId));

        if (apartment.getAdmin() != null && apartment.getAdmin().getRole() == Role.ADMIN && !"ACTIVE".equalsIgnoreCase(apartment.getAdmin().getStatus())) {
            throw new IllegalArgumentException("Account verification required. Please verify your community admin account before registering households.");
        }

        if (householdRepository.findByApartmentIdAndFlatNumber(apartmentId, request.getFlatNumber()).isPresent()) {
            throw new IllegalArgumentException("Flat number " + request.getFlatNumber() + " already exists in this apartment");
        }

        Household household = new Household();
        household.setApartment(apartment);
        household.setFlatNumber(request.getFlatNumber());
        household.setFlatSizeSqft(request.getFlatSizeSqft());
        household.setOccupancyCount(request.getOccupancyCount());
        household.setMeterStatus(MeterStatus.INACTIVE);

        return householdRepository.save(household);
    }

    @Transactional
    public void assignResident(Long householdId, AssignResidentRequest request) {
        Household household = householdRepository.findById(householdId)
            .orElseThrow(() -> new IllegalArgumentException("Household not found with ID: " + householdId));

        User user = userRepository.findByUsername(request.getResidentUsername())
            .orElseThrow(() -> new IllegalArgumentException("User not found with username: " + request.getResidentUsername()));

        if (user.getRole() != Role.RESIDENT) {
            throw new IllegalArgumentException("User is not a resident and cannot be assigned to a household");
        }

        user.setHousehold(household);
        userRepository.save(user);
    }

    @Transactional
    public Household configureMeter(Long householdId, MeterConfigRequest request) {
        Household household = householdRepository.findById(householdId)
            .orElseThrow(() -> new IllegalArgumentException("Household not found with ID: " + householdId));

        if (household.getMeterNumber() == null || !household.getMeterNumber().equals(request.getMeterNumber())) {
            if (householdRepository.existsByMeterNumber(request.getMeterNumber())) {
                throw new IllegalArgumentException("Meter number " + request.getMeterNumber() + " is already configured for another household");
            }
        }

        MeterStatus status;
        try {
            status = MeterStatus.valueOf(request.getMeterStatus().toUpperCase());
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new IllegalArgumentException("Invalid meter status. Status must be ACTIVE, INACTIVE, or FAULTY");
        }

        household.setMeterNumber(request.getMeterNumber());
        household.setMeterStatus(status);
        household.setInitialMeterReading(request.getInitialMeterReading());

        return householdRepository.save(household);
    }

    @Transactional(readOnly = true)
    public Household getHouseholdById(Long id) {
        Household household = householdRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Household not found with ID: " + id));
        userRepository.findByHouseholdId(id)
            .ifPresent(user -> {
                household.setResidentName(user.getFullName() != null && !user.getFullName().trim().isEmpty() ? user.getFullName() : user.getUsername());
                household.setResidentUsername(user.getUsername());
                household.setResidentEmail(user.getEmail());
                household.setResidentStatus(user.getStatus() != null ? user.getStatus() : "ACTIVE");
            });
        return household;
    }

    @Transactional(readOnly = true)
    public List<Household> getHouseholdsByApartmentId(Long apartmentId) {
        List<Household> households = new ArrayList<>(householdRepository.findByApartmentId(apartmentId));
        for (Household hh : households) {
            userRepository.findByHouseholdId(hh.getId())
                .ifPresent(user -> {
                    hh.setResidentName(user.getFullName() != null && !user.getFullName().trim().isEmpty() ? user.getFullName() : user.getUsername());
                    hh.setResidentUsername(user.getUsername());
                    hh.setResidentEmail(user.getEmail());
                    hh.setResidentStatus(user.getStatus() != null ? user.getStatus() : "ACTIVE");
                });
        }

        households.sort((h1, h2) -> {
            String f1 = h1.getFlatNumber() != null ? h1.getFlatNumber() : "";
            String f2 = h2.getFlatNumber() != null ? h2.getFlatNumber() : "";
            int cmp = compareNatural(f1, f2);
            if (cmp != 0) return cmp;
            return Long.compare(h1.getId() != null ? h1.getId() : 0L, h2.getId() != null ? h2.getId() : 0L);
        });

        return households;
    }

    private int compareNatural(String s1, String s2) {
        if (s1.equals(s2)) return 0;
        String[] parts1 = s1.split("(?<=\\D)(?=\\d)|(?<=\\d)(?=\\D)");
        String[] parts2 = s2.split("(?<=\\D)(?=\\d)|(?<=\\d)(?=\\D)");
        int minLen = Math.min(parts1.length, parts2.length);
        for (int i = 0; i < minLen; i++) {
            String p1 = parts1[i];
            String p2 = parts2[i];
            if (p1.matches("\\d+") && p2.matches("\\d+")) {
                try {
                    long n1 = Long.parseLong(p1);
                    long n2 = Long.parseLong(p2);
                    if (n1 != n2) {
                        return Long.compare(n1, n2);
                    }
                } catch (NumberFormatException ignored) {}
            }
            int cmp = p1.compareToIgnoreCase(p2);
            if (cmp != 0) return cmp;
        }
        return Integer.compare(parts1.length, parts2.length);
    }
}
