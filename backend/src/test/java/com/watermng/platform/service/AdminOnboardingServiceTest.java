package com.watermng.platform.service;

import com.watermng.platform.dto.OnboardResidentRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AdminOnboardingServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private ApartmentRepository apartmentRepository;

    @Mock
    private HouseholdRepository householdRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AdminOnboardingService adminOnboardingService;

    private User adminUser;
    private OnboardResidentRequest request;

    @BeforeEach
    public void setup() {
        adminUser = new User();
        adminUser.setId(99L);
        adminUser.setUsername("admin");
        adminUser.setRole(Role.ADMIN);

        request = new OnboardResidentRequest();
        request.setName("Alice Resident");
        request.setApartmentName("Green Acres");
        request.setFlatNumber("D-502");
        request.setMeterNumber("MTR-502");
        request.setPassword("password123");
    }

    @Test
    public void onboardResident_NewUser_Success() {
        when(userRepository.findAll()).thenReturn(Collections.singletonList(adminUser));
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(adminUser));
        when(apartmentRepository.findByNameIgnoreCaseAndAdminId("Green Acres", 99L)).thenReturn(Optional.empty());
        when(apartmentRepository.save(any(Apartment.class))).thenAnswer(i -> {
            Apartment a = i.getArgument(0);
            a.setId(1L);
            return a;
        });

        when(householdRepository.findByApartmentIdAndFlatNumber(1L, "D-502")).thenReturn(Optional.empty());
        when(householdRepository.save(any(Household.class))).thenAnswer(i -> {
            Household h = i.getArgument(0);
            h.setId(2L);
            return h;
        });

        when(userRepository.findByUsername("Alice Resident")).thenReturn(Optional.empty());
        when(userRepository.findByUsernameIgnoreCase("Alice Resident")).thenReturn(Optional.empty());
        when(userRepository.findByEmailIgnoreCase("alice_resident@hydrotrack.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("password123")).thenReturn("hashedPassword");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(3L);
            return u;
        });

        User result = adminOnboardingService.onboardResident(request);

        assertNotNull(result);
        assertEquals("Alice Resident", result.getUsername());
        assertEquals(Role.RESIDENT, result.getRole());
        assertNotNull(result.getHousehold());
        assertEquals("D-502", result.getHousehold().getFlatNumber());
        assertEquals("MTR-502", result.getHousehold().getMeterNumber());

        verify(userRepository, times(1)).save(any(User.class));
        verify(householdRepository, times(1)).save(any(Household.class));
    }

    @Test
    public void onboardResident_ExistingUser_UpdatesHousehold() {
        when(userRepository.findAll()).thenReturn(Collections.singletonList(adminUser));
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(adminUser));
        when(apartmentRepository.findByNameIgnoreCaseAndAdminId("Green Acres", 99L)).thenReturn(Optional.empty());
        when(apartmentRepository.save(any(Apartment.class))).thenAnswer(i -> {
            Apartment a = i.getArgument(0);
            a.setId(1L);
            return a;
        });

        when(householdRepository.findByApartmentIdAndFlatNumber(1L, "D-502")).thenReturn(Optional.empty());
        when(householdRepository.save(any(Household.class))).thenAnswer(i -> {
            Household h = i.getArgument(0);
            h.setId(2L);
            return h;
        });

        User existingUser = new User();
        existingUser.setId(55L);
        existingUser.setUsername("Alice Resident");
        existingUser.setRole(Role.RESIDENT);

        when(userRepository.findByUsername("Alice Resident")).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.encode("password123")).thenReturn("hashedPassword");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User result = adminOnboardingService.onboardResident(request);

        assertNotNull(result);
        assertEquals(55L, result.getId());
        assertEquals("D-502", result.getHousehold().getFlatNumber());
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    public void onboardResident_AdminNotFound_ThrowsException() {
        when(userRepository.findAll()).thenReturn(Collections.emptyList());
        when(userRepository.findByUsername("admin")).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> {
            adminOnboardingService.onboardResident(request);
        });
    }
}
