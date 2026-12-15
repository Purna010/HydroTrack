package com.watermng.platform.service;

import com.watermng.platform.dto.AssignResidentRequest;
import com.watermng.platform.dto.HouseholdRequest;
import com.watermng.platform.dto.MeterConfigRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.ApartmentRepository;
import com.watermng.platform.repository.HouseholdRepository;
import com.watermng.platform.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class HouseholdServiceTest {

    @Mock
    private HouseholdRepository householdRepository;

    @Mock
    private ApartmentRepository apartmentRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private HouseholdService householdService;

    private Apartment apartment;
    private HouseholdRequest householdRequest;

    @BeforeEach
    public void setup() {
        apartment = new Apartment();
        apartment.setId(1L);
        apartment.setName("Lotus Gardens");

        householdRequest = new HouseholdRequest();
        householdRequest.setFlatNumber("B-204");
        householdRequest.setFlatSizeSqft(1250.0);
        householdRequest.setOccupancyCount(3);
    }

    @Test
    public void createHousehold_Success() {
        when(apartmentRepository.findById(1L)).thenReturn(Optional.of(apartment));
        when(householdRepository.findByApartmentIdAndFlatNumber(1L, "B-204")).thenReturn(Optional.empty());
        when(householdRepository.save(any(Household.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Household result = householdService.createHousehold(1L, householdRequest);

        assertNotNull(result);
        assertEquals("B-204", result.getFlatNumber());
        assertEquals(1250.0, result.getFlatSizeSqft());
        verify(householdRepository, times(1)).save(any(Household.class));
    }

    @Test
    public void createHousehold_DuplicateFlatNumber() {
        when(apartmentRepository.findById(1L)).thenReturn(Optional.of(apartment));
        when(householdRepository.findByApartmentIdAndFlatNumber(1L, "B-204")).thenReturn(Optional.of(new Household()));

        assertThrows(IllegalArgumentException.class, () -> {
            householdService.createHousehold(1L, householdRequest);
        });

        verify(householdRepository, never()).save(any(Household.class));
    }

    @Test
    public void assignResident_Success() {
        Household household = new Household();
        household.setId(5L);

        User user = new User();
        user.setUsername("resident_user");
        user.setRole(Role.RESIDENT);

        AssignResidentRequest request = new AssignResidentRequest();
        request.setResidentUsername("resident_user");

        when(householdRepository.findById(5L)).thenReturn(Optional.of(household));
        when(userRepository.findByUsername("resident_user")).thenReturn(Optional.of(user));

        householdService.assignResident(5L, request);

        assertEquals(household, user.getHousehold());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    public void assignResident_NotResidentRole() {
        Household household = new Household();
        household.setId(5L);

        User user = new User();
        user.setUsername("admin_user");
        user.setRole(Role.ADMIN);

        AssignResidentRequest request = new AssignResidentRequest();
        request.setResidentUsername("admin_user");

        when(householdRepository.findById(5L)).thenReturn(Optional.of(household));
        when(userRepository.findByUsername("admin_user")).thenReturn(Optional.of(user));

        assertThrows(IllegalArgumentException.class, () -> {
            householdService.assignResident(5L, request);
        });

        verify(userRepository, never()).save(user);
    }

    @Test
    public void configureMeter_Success() {
        Household household = new Household();
        household.setId(5L);
        household.setMeterNumber(null);

        MeterConfigRequest request = new MeterConfigRequest();
        request.setMeterNumber("MTR-7788");
        request.setMeterStatus("ACTIVE");
        request.setInitialMeterReading(100.0);

        when(householdRepository.findById(5L)).thenReturn(Optional.of(household));
        when(householdRepository.existsByMeterNumber("MTR-7788")).thenReturn(false);
        when(householdRepository.save(any(Household.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Household result = householdService.configureMeter(5L, request);

        assertNotNull(result);
        assertEquals("MTR-7788", result.getMeterNumber());
        assertEquals(MeterStatus.ACTIVE, result.getMeterStatus());
        assertEquals(100.0, result.getInitialMeterReading());
        verify(householdRepository, times(1)).save(household);
    }
}
