package com.watermng.platform.service;

import com.watermng.platform.dto.AlertSettingRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AlertEngineServiceTest {

    @Mock
    private AlertRepository alertRepository;

    @Mock
    private AlertSettingRepository alertSettingRepository;

    @Mock
    private ApartmentRepository apartmentRepository;

    @Mock
    private HouseholdRepository householdRepository;

    @Mock
    private WaterUsageLogRepository waterUsageLogRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AlertEngineService alertEngineService;

    private Apartment apartment;
    private Household household;
    private AlertSetting alertSetting;

    @BeforeEach
    public void setup() {
        apartment = new Apartment();
        apartment.setId(1L);
        apartment.setName("Green Heights");

        household = new Household();
        household.setId(10L);
        household.setApartment(apartment);
        household.setFlatNumber("A-101");
        household.setMeterStatus(MeterStatus.ACTIVE);

        alertSetting = new AlertSetting();
        alertSetting.setId(100L);
        alertSetting.setApartment(apartment);
        alertSetting.setDailyThresholdKl(2.0);
        alertSetting.setSigmaMultiplier(2.0);
        alertSetting.setEmailNotificationsEnabled(true);
    }

    @Test
    public void testStatisticalOutlierLeakFlagging() {
        when(apartmentRepository.findById(1L)).thenReturn(Optional.of(apartment));
        when(alertSettingRepository.findByApartmentId(1L)).thenReturn(Optional.of(alertSetting));
        when(householdRepository.findByApartmentId(1L)).thenReturn(Collections.singletonList(household));

        // Create baseline logs: readings around 0.5 kL, and latest reading is a huge spike: 5.0 kL
        List<WaterUsageLog> logs = new ArrayList<>();
        double[] values = { 0.5, 0.45, 0.52, 0.48, 0.55, 5.0 }; // 6 days
        for (int i = 0; i < values.length; i++) {
            WaterUsageLog log = new WaterUsageLog();
            log.setId((long) (i + 1));
            log.setHousehold(household);
            log.setReadingDate(LocalDate.now().minusDays(values.length - 1 - i));
            log.setMeterReading(100.0 + (i * 2));
            log.setConsumption(values[i]);
            logs.add(log);
        }

        when(waterUsageLogRepository.findByHouseholdId(10L)).thenReturn(logs);
        when(alertRepository.findByHouseholdIdAndStatusOrderByCreatedAtDesc(10L, AlertStatus.ACTIVE)).thenReturn(Collections.emptyList());
        when(alertRepository.save(any(Alert.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<Alert> generated = alertEngineService.runLeakDetectionAudit(1L, "TEST_RUNNER");

        assertNotNull(generated);
        assertFalse(generated.isEmpty());

        // Should detect statistical outlier potential leak
        Alert leakAlert = generated.stream()
                .filter(a -> a.getAlertType() == AlertType.LEAK_SUSPECTED_OUTLIER)
                .findFirst()
                .orElse(null);

        assertNotNull(leakAlert);
        assertEquals(AlertStatus.ACTIVE, leakAlert.getStatus());
        assertTrue(leakAlert.getConsumption() >= 5.0);
        assertTrue(leakAlert.getMessage().contains("above the household historical baseline"));
    }

    @Test
    public void testNormalUsageNoLeakAlert() {
        when(apartmentRepository.findById(1L)).thenReturn(Optional.of(apartment));
        when(alertSettingRepository.findByApartmentId(1L)).thenReturn(Optional.of(alertSetting));
        when(householdRepository.findByApartmentId(1L)).thenReturn(Collections.singletonList(household));

        // Consistent, stable water usage: 0.48 to 0.52 kL
        List<WaterUsageLog> logs = new ArrayList<>();
        double[] values = { 0.50, 0.48, 0.51, 0.49, 0.52, 0.50 };
        for (int i = 0; i < values.length; i++) {
            WaterUsageLog log = new WaterUsageLog();
            log.setId((long) (i + 1));
            log.setHousehold(household);
            log.setReadingDate(LocalDate.now().minusDays(values.length - 1 - i));
            log.setMeterReading(100.0 + (i * 2));
            log.setConsumption(values[i]);
            logs.add(log);
        }

        when(waterUsageLogRepository.findByHouseholdId(10L)).thenReturn(logs);

        List<Alert> generated = alertEngineService.runLeakDetectionAudit(1L, "TEST_RUNNER");

        assertNotNull(generated);
        // No outlier should be flagged
        assertTrue(generated.stream().noneMatch(a -> a.getAlertType() == AlertType.LEAK_SUSPECTED_OUTLIER));
    }

    @Test
    public void testAcknowledgeAndResolveAlert() {
        Alert alert = new Alert();
        alert.setId(500L);
        alert.setApartment(apartment);
        alert.setHousehold(household);
        alert.setStatus(AlertStatus.ACTIVE);
        alert.setAlertType(AlertType.LEAK_SUSPECTED_OUTLIER);

        when(alertRepository.findById(500L)).thenReturn(Optional.of(alert));
        when(alertRepository.save(any(Alert.class))).thenAnswer(i -> i.getArgument(0));
        when(userRepository.findByUsername("admin")).thenReturn(Optional.empty());

        Alert acked = alertEngineService.acknowledgeAlert(500L, "admin");
        assertEquals(AlertStatus.ACKNOWLEDGED, acked.getStatus());

        Alert resolved = alertEngineService.resolveAlert(500L, "admin");
        assertEquals(AlertStatus.RESOLVED, resolved.getStatus());
    }

    @Test
    public void testUpdateAlertSettings() {
        when(apartmentRepository.findById(1L)).thenReturn(Optional.of(apartment));
        when(alertSettingRepository.findByApartmentId(1L)).thenReturn(Optional.of(alertSetting));
        when(alertSettingRepository.save(any(AlertSetting.class))).thenAnswer(i -> i.getArgument(0));

        AlertSettingRequest req = new AlertSettingRequest();
        req.setDailyThresholdKl(3.0);
        req.setSigmaMultiplier(2.5);
        req.setEmailNotificationsEnabled(false);

        AlertSetting updated = alertEngineService.updateAlertSettings(1L, req);
        assertEquals(3.0, updated.getDailyThresholdKl());
        assertEquals(2.5, updated.getSigmaMultiplier());
        assertFalse(updated.getEmailNotificationsEnabled());
    }
}
