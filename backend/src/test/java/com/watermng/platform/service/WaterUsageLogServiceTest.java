package com.watermng.platform.service;

import com.watermng.platform.dto.WaterUsageLogRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class WaterUsageLogServiceTest {

    @Mock
    private WaterUsageLogRepository waterUsageLogRepository;

    @Mock
    private HouseholdRepository householdRepository;

    @Mock
    private BillingCycleRepository billingCycleRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private WaterUsageLogService waterUsageLogService;

    private Household household;
    private User user;
    private BillingCycle billingCycle;
    private WaterUsageLogRequest request;

    @BeforeEach
    public void setup() {
        Apartment apartment = new Apartment();
        apartment.setId(1L);

        household = new Household();
        household.setId(2L);
        household.setApartment(apartment);
        household.setFlatNumber("C-303");
        household.setInitialMeterReading(50.0);

        user = new User();
        user.setUsername("admin_user");

        billingCycle = new BillingCycle();
        billingCycle.setId(3L);
        billingCycle.setStatus(BillingStatus.OPEN);

        request = new WaterUsageLogRequest();
        request.setReadingDate(LocalDate.now());
        request.setMeterReading(65.0);
    }

    @Test
    public void addManualReading_Success() {
        when(householdRepository.findById(2L)).thenReturn(Optional.of(household));
        when(userRepository.findByUsername("admin_user")).thenReturn(Optional.of(user));
        when(billingCycleRepository.findByApartmentIdAndStatus(1L, BillingStatus.OPEN))
            .thenReturn(List.of(billingCycle));
        
        when(waterUsageLogRepository.findByHouseholdIdAndReadingDate(2L, request.getReadingDate()))
            .thenReturn(Optional.empty());
        
        when(waterUsageLogRepository.findFirstByHouseholdIdOrderByReadingDateDesc(2L))
            .thenReturn(Optional.empty()); // No previous readings, will compare with initial reading (50.0)

        when(waterUsageLogRepository.save(any(WaterUsageLog.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        WaterUsageLog result = waterUsageLogService.addManualReading(2L, request, "admin_user");

        assertNotNull(result);
        assertEquals(65.0, result.getMeterReading());
        assertEquals(15.0, result.getConsumption()); // 65.0 - 50.0 = 15.0
        verify(waterUsageLogRepository, times(1)).save(any(WaterUsageLog.class));
    }

    @Test
    public void addManualReading_NoOpenBillingCycle_AutoCreatesCycle() {
        when(householdRepository.findById(2L)).thenReturn(Optional.of(household));
        when(userRepository.findByUsername("admin_user")).thenReturn(Optional.of(user));
        when(billingCycleRepository.findByApartmentIdAndStatus(1L, BillingStatus.OPEN))
            .thenReturn(Collections.emptyList());
        when(billingCycleRepository.save(any(BillingCycle.class))).thenReturn(billingCycle);
        when(waterUsageLogRepository.findByHouseholdIdAndReadingDate(2L, request.getReadingDate()))
            .thenReturn(Optional.empty());
        when(waterUsageLogRepository.findFirstByHouseholdIdOrderByReadingDateDesc(2L))
            .thenReturn(Optional.empty());
        when(waterUsageLogRepository.save(any(WaterUsageLog.class))).thenAnswer(i -> {
            WaterUsageLog saved = i.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        WaterUsageLog result = waterUsageLogService.addManualReading(2L, request, "admin_user");
        assertNotNull(result);
        verify(billingCycleRepository, times(1)).save(any(BillingCycle.class));
        verify(waterUsageLogRepository, times(1)).save(any(WaterUsageLog.class));
    }

    @Test
    public void addManualReading_DuplicateDate() {
        when(householdRepository.findById(2L)).thenReturn(Optional.of(household));
        when(userRepository.findByUsername("admin_user")).thenReturn(Optional.of(user));
        when(billingCycleRepository.findByApartmentIdAndStatus(1L, BillingStatus.OPEN))
            .thenReturn(List.of(billingCycle));
        
        when(waterUsageLogRepository.findByHouseholdIdAndReadingDate(2L, request.getReadingDate()))
            .thenReturn(Optional.of(new WaterUsageLog())); // Duplicate reading already exists

        assertThrows(IllegalArgumentException.class, () -> {
            waterUsageLogService.addManualReading(2L, request, "admin_user");
        });

        verify(waterUsageLogRepository, never()).save(any(WaterUsageLog.class));
    }

    @Test
    public void addManualReading_NegativeConsumption() {
        request.setMeterReading(40.0); // Less than initial reading (50.0)

        when(householdRepository.findById(2L)).thenReturn(Optional.of(household));
        when(userRepository.findByUsername("admin_user")).thenReturn(Optional.of(user));
        when(billingCycleRepository.findByApartmentIdAndStatus(1L, BillingStatus.OPEN))
            .thenReturn(List.of(billingCycle));
        
        when(waterUsageLogRepository.findByHouseholdIdAndReadingDate(2L, request.getReadingDate()))
            .thenReturn(Optional.empty());
        
        when(waterUsageLogRepository.findFirstByHouseholdIdOrderByReadingDateDesc(2L))
            .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> {
            waterUsageLogService.addManualReading(2L, request, "admin_user");
        });

        verify(waterUsageLogRepository, never()).save(any(WaterUsageLog.class));
    }
}
