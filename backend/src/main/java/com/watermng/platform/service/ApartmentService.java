package com.watermng.platform.service;

import com.watermng.platform.dto.ApartmentRequest;
import com.watermng.platform.model.Apartment;
import com.watermng.platform.repository.ApartmentRepository;
import com.watermng.platform.model.Role;
import com.watermng.platform.model.User;
import com.watermng.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class ApartmentService {

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public Apartment createApartment(ApartmentRequest request, String adminUsername) {
        User admin = userRepository.findByUsername(adminUsername)
            .orElseThrow(() -> new IllegalArgumentException("Admin user not found: " + adminUsername));

        if (admin.getRole() == Role.ADMIN && !"ACTIVE".equalsIgnoreCase(admin.getStatus())) {
            throw new IllegalArgumentException("Account verification required. Please verify your community admin account before registering apartments.");
        }

        Apartment apartment = new Apartment();
        apartment.setName(request.getName());
        apartment.setAddress(request.getAddress());
        apartment.setTotalFlats(request.getTotalFlats());
        if (admin.getRole() == Role.ADMIN) {
            apartment.setAdmin(admin);
        } else {
            apartment.setAdmin(null);
        }
        return apartmentRepository.save(apartment);
    }

    @Transactional
    public Apartment createApartment(ApartmentRequest request) {
        String defaultAdmin = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.ADMIN)
                .map(User::getUsername)
                .findFirst()
                .orElse("admin");
        return createApartment(request, defaultAdmin);
    }

    @Transactional(readOnly = true)
    public Apartment getApartmentById(Long id) {
        return apartmentRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public List<Apartment> getApartmentsByAdmin(String username) {
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        if (user.getRole() == Role.PLATFORM_ADMIN) {
            return apartmentRepository.findAll();
        } else if (user.getRole() == Role.ADMIN) {
            return apartmentRepository.findByAdminId(user.getId());
        } else if (user.getRole() == Role.RESIDENT && user.getHousehold() != null && user.getHousehold().getApartment() != null) {
            return List.of(user.getHousehold().getApartment());
        }
        return List.of();
    }

    @Transactional(readOnly = true)
    public List<Apartment> getAllApartments() {
        return apartmentRepository.findAll();
    }
}
