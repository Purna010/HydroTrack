package com.watermng.platform.service;

import com.watermng.platform.dto.GenerateBillRequest;
import com.watermng.platform.dto.OpenBillingCycleRequest;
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
public class ChargeDistributionTest {

    @Mock
    private BillRepository billRepository;

    @Mock
    private ApartmentRepository apartmentRepository;

    @Mock
    private HouseholdRepository householdRepository;

    @Mock
    private BillingCycleRepository billingCycleRepository;

    @Mock
    private WaterUsageLogRepository waterUsageLogRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TariffPlanRepository tariffPlanRepository;

    @Mock
    private BulkWaterPurchaseRepository bulkWaterPurchaseRepository;

    @InjectMocks
    private BillingService billingService;

    private User adminUser;
    private Apartment apartment;
    private BillingCycle cycle;
    private Household meteredHh1;
    private Household meteredHh2;
    private Household unmeteredHh;

    @BeforeEach
    public void setup() {
        adminUser = new User();
        adminUser.setId(1L);
        adminUser.setUsername("admin");
        adminUser.setRole(Role.ADMIN);

        apartment = new Apartment();
        apartment.setId(10L);
        apartment.setName("Green Heights");
        apartment.setAdmin(adminUser);

        cycle = new BillingCycle();
        cycle.setId(100L);
        cycle.setName("September 2026");
        cycle.setApartment(apartment);
        cycle.setStatus(BillingStatus.OPEN);

        meteredHh1 = new Household();
        meteredHh1.setId(201L);
        meteredHh1.setApartment(apartment);
        meteredHh1.setFlatNumber("101");
        meteredHh1.setMeterStatus(MeterStatus.ACTIVE);
        meteredHh1.setMeterNumber("MTR-101");
        meteredHh1.setFlatSizeSqft(1200.0);

        meteredHh2 = new Household();
        meteredHh2.setId(202L);
        meteredHh2.setApartment(apartment);
        meteredHh2.setFlatNumber("102");
        meteredHh2.setMeterStatus(MeterStatus.ACTIVE);
        meteredHh2.setMeterNumber("MTR-102");
        meteredHh2.setFlatSizeSqft(1200.0);

        unmeteredHh = new Household();
        unmeteredHh.setId(203L);
        unmeteredHh.setApartment(apartment);
        unmeteredHh.setFlatNumber("103");
        unmeteredHh.setMeterStatus(MeterStatus.FAULTY);
        unmeteredHh.setFlatSizeSqft(1600.0);
    }

    @Test
    public void testProportionalChargeDistributionWithUnmeteredAreaFallback() {
        GenerateBillRequest request = new GenerateBillRequest();
        request.setApartmentId(10L);
        request.setBillingCycleId(100L);
        request.setCalculationMode("PROPORTIONAL_DISTRIBUTION");
        request.setTotalOperatingCost(4000.0);
        request.setSharedAreaCost(300.0);
        request.setFixedCharges(50.0);
        request.setDueDays(15);

        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(adminUser));
        when(apartmentRepository.findById(10L)).thenReturn(Optional.of(apartment));
        when(billingCycleRepository.findById(100L)).thenReturn(Optional.of(cycle));

        List<Household> households = Arrays.asList(meteredHh1, meteredHh2, unmeteredHh);
        when(householdRepository.findByApartmentId(10L)).thenReturn(households);

        // Hh1 log: 20 kL
        WaterUsageLog log1 = new WaterUsageLog();
        log1.setConsumption(20.0);
        when(waterUsageLogRepository.findByHouseholdId(201L)).thenReturn(Collections.singletonList(log1));

        // Hh2 log: 60 kL
        WaterUsageLog log2 = new WaterUsageLog();
        log2.setConsumption(60.0);
        when(waterUsageLogRepository.findByHouseholdId(202L)).thenReturn(Collections.singletonList(log2));

        when(billRepository.findByHouseholdIdAndBillingCycleId(anyLong(), anyLong())).thenReturn(Optional.empty());
        when(billRepository.save(any(Bill.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<Bill> bills = billingService.generateBillsForApartment(request, "admin");

        assertNotNull(bills);
        assertEquals(3, bills.size());

        // Total area = 1200 + 1200 + 1600 = 4000 sqft
        // Unmetered ratio = 1600 / 4000 = 0.40 -> unmetered pool = 4000 * 0.40 = 1600
        // Metered pool = 4000 - 1600 = 2400
        // Total metered consumption = 20 + 60 = 80 kL
        // Hh1 consumption share: 20 / 80 = 25% -> Water charge = 2400 * 0.25 = 600
        // Hh2 consumption share: 60 / 80 = 75% -> Water charge = 2400 * 0.75 = 1800
        // Unmetered Hh3 area share: 100% of unmetered area -> Water charge = 1600
        // Shared area allocation per household = 300 / 3 = 100
        // Fixed charges per household = 50

        Bill b1 = bills.stream().filter(b -> b.getHousehold().getId().equals(201L)).findFirst().orElseThrow();
        assertEquals("PROPORTIONAL_CONSUMPTION", b1.getDistributionMethod());
        assertEquals(600.0, b1.getWaterCharges(), 0.01);
        assertEquals(100.0, b1.getSharedAreaAllocation(), 0.01);
        assertEquals(50.0, b1.getFixedCharges(), 0.01);
        assertEquals(750.0, b1.getTotalAmount(), 0.01);

        Bill b2 = bills.stream().filter(b -> b.getHousehold().getId().equals(202L)).findFirst().orElseThrow();
        assertEquals("PROPORTIONAL_CONSUMPTION", b2.getDistributionMethod());
        assertEquals(1800.0, b2.getWaterCharges(), 0.01);
        assertEquals(100.0, b2.getSharedAreaAllocation(), 0.01);
        assertEquals(1950.0, b2.getTotalAmount(), 0.01);

        Bill b3 = bills.stream().filter(b -> b.getHousehold().getId().equals(203L)).findFirst().orElseThrow();
        assertEquals("AREA_FALLBACK", b3.getDistributionMethod());
        assertEquals(1600.0, b3.getWaterCharges(), 0.01);
        assertEquals(100.0, b3.getSharedAreaAllocation(), 0.01);
        assertEquals(1750.0, b3.getTotalAmount(), 0.01);
    }

    @Test
    public void testTieredTariffCalculation() {
        GenerateBillRequest request = new GenerateBillRequest();
        request.setApartmentId(10L);
        request.setBillingCycleId(100L);
        request.setCalculationMode("TIERED_TARIFF");
        request.setRatePerKl(20.0);
        request.setFixedCharges(50.0);
        request.setDueDays(15);

        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(adminUser));
        when(apartmentRepository.findById(10L)).thenReturn(Optional.of(apartment));
        when(billingCycleRepository.findById(100L)).thenReturn(Optional.of(cycle));

        // Hh1 has 14 kL consumption (10 base + 4 excess)
        when(householdRepository.findByApartmentId(10L)).thenReturn(Collections.singletonList(meteredHh1));

        WaterUsageLog log = new WaterUsageLog();
        log.setMeterReading(100.0);
        log.setConsumption(14.0);
        when(waterUsageLogRepository.findByHouseholdId(201L)).thenReturn(Collections.singletonList(log));

        // Tariff plan: base slab 10 kL @ 20, excess @ 35
        TariffPlan tariff = new TariffPlan();
        tariff.setBaseRate(20.0);
        tariff.setExcessRate(35.0);
        tariff.setBaseThresholdKl(10.0);
        when(tariffPlanRepository.findFirstByApartmentIdOrderByIdDesc(10L)).thenReturn(Optional.of(tariff));

        when(billRepository.findByHouseholdIdAndBillingCycleId(anyLong(), anyLong())).thenReturn(Optional.empty());
        when(billRepository.save(any(Bill.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<Bill> bills = billingService.generateBillsForApartment(request, "admin");

        assertNotNull(bills);
        assertEquals(1, bills.size());

        Bill bill = bills.get(0);
        assertEquals(10.0, bill.getBaseConsumptionKl(), 0.01);
        assertEquals(4.0, bill.getExcessConsumptionKl(), 0.01);
        // Base charges = 10 * 20 = 200
        assertEquals(200.0, bill.getBaseCharges(), 0.01);
        // Excess charges = 4 * 35 = 140
        assertEquals(140.0, bill.getExcessCharges(), 0.01);
        // Water charges = 200 + 140 = 340
        assertEquals(340.0, bill.getWaterCharges(), 0.01);
        // Fixed charges = 50
        assertEquals(50.0, bill.getFixedCharges(), 0.01);
        // Total = 340 + 50 = 390
        assertEquals(390.0, bill.getTotalAmount(), 0.01);
    }

    @Test
    public void testBillingCycleLifecycle() {
        OpenBillingCycleRequest openReq = new OpenBillingCycleRequest();
        openReq.setApartmentId(10L);
        openReq.setName("October 2026");
        openReq.setStartDate(LocalDate.of(2026, 10, 1));
        openReq.setEndDate(LocalDate.of(2026, 10, 31));

        when(apartmentRepository.findById(10L)).thenReturn(Optional.of(apartment));
        when(billingCycleRepository.findByApartmentIdAndStatus(10L, BillingStatus.OPEN)).thenReturn(Collections.emptyList());
        when(billingCycleRepository.save(any(BillingCycle.class))).thenAnswer(i -> {
            BillingCycle c = i.getArgument(0);
            c.setId(101L);
            return c;
        });

        BillingCycle opened = billingService.openNewCycle(openReq, "admin");
        assertNotNull(opened);
        assertEquals(BillingStatus.OPEN, opened.getStatus());

        // Finalize cycle
        when(billingCycleRepository.findById(101L)).thenReturn(Optional.of(opened));
        BillingCycle finalized = billingService.finalizeCycle(101L, "admin");
        assertEquals(BillingStatus.FINALIZED, finalized.getStatus());

        // Archive cycle
        BillingCycle archived = billingService.archiveCycle(101L, "admin");
        assertEquals(BillingStatus.ARCHIVED, archived.getStatus());
    }
}
