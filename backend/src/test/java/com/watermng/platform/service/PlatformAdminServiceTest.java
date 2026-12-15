package com.watermng.platform.service;

import com.watermng.platform.dto.*;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class PlatformAdminServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private ApartmentRepository apartmentRepository;

    @Mock
    private HouseholdRepository householdRepository;

    @Mock
    private BillRepository billRepository;

    @Mock
    private BulkWaterPurchaseRepository bulkWaterPurchaseRepository;

    @Mock
    private AlertRepository alertRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private PlatformAdminService platformAdminService;

    private User communityAdmin;
    private Apartment apartment;

    @BeforeEach
    public void setup() {
        communityAdmin = new User();
        communityAdmin.setId(10L);
        communityAdmin.setUsername("kiran_admin");
        communityAdmin.setEmail("kiran@hydrotrack.com");
        communityAdmin.setFullName("Kiran Patel");
        communityAdmin.setRole(Role.ADMIN);
        communityAdmin.setStatus("ACTIVE");

        apartment = new Apartment();
        apartment.setId(100L);
        apartment.setName("Palm Grove Heights");
        apartment.setAddress("MG Road");
        apartment.setTotalFlats(40);
        apartment.setAdmin(communityAdmin);
    }

    @Test
    public void testGetDashboardStats() {
        when(apartmentRepository.findAll()).thenReturn(Collections.singletonList(apartment));
        when(userRepository.findByRole(Role.ADMIN)).thenReturn(Collections.singletonList(communityAdmin));

        Household hh = new Household();
        hh.setId(501L);
        hh.setMeterNumber("MTR-501");
        hh.setMeterStatus(MeterStatus.ACTIVE);

        when(householdRepository.findByApartmentId(100L)).thenReturn(Collections.singletonList(hh));

        Bill bill = new Bill();
        bill.setId(1L);
        bill.setTotalConsumptionKl(25.0);
        bill.setTotalAmount(500.0);
        bill.setStatus(PaymentStatus.PAID);

        when(billRepository.findByHouseholdApartmentId(100L)).thenReturn(Collections.singletonList(bill));

        BulkWaterPurchase purchase = new BulkWaterPurchase();
        purchase.setVolumeKl(30.0);
        when(bulkWaterPurchaseRepository.findByApartmentIdOrderByPurchaseDateDesc(100L))
            .thenReturn(Collections.singletonList(purchase));

        when(alertRepository.countByApartmentIdAndStatus(100L, AlertStatus.ACTIVE)).thenReturn(1L);

        PlatformAdminDashboardDTO stats = platformAdminService.getDashboardStats();

        assertNotNull(stats);
        assertEquals(1, stats.getTotalApartments());
        assertEquals(1, stats.getTotalCommunityAdmins());
        assertEquals(1, stats.getTotalHouseholds());
        assertEquals(1, stats.getTotalActiveMeters());
        assertEquals(30.0, stats.getTotalWaterPurchasedKl(), 0.01);
        assertEquals(25.0, stats.getTotalWaterBilledKl(), 0.01);
        assertEquals(500.0, stats.getTotalRevenueBilled(), 0.01);
        assertEquals(500.0, stats.getTotalRevenueCollected(), 0.01);
        assertEquals(100, stats.getCollectionRate());
        assertEquals(1, stats.getActiveLeakAlertsCount());
        assertEquals(1, stats.getCommunitySummaries().size());
        assertEquals("Palm Grove Heights", stats.getCommunitySummaries().get(0).getApartmentName());
    }

    @Test
    public void testGetAllCommunityAdmins() {
        when(userRepository.findByRole(Role.ADMIN)).thenReturn(Collections.singletonList(communityAdmin));
        when(apartmentRepository.findByAdminId(10L)).thenReturn(Collections.singletonList(apartment));
        when(householdRepository.findByApartmentId(100L)).thenReturn(Collections.emptyList());
        when(billRepository.findByHouseholdApartmentId(100L)).thenReturn(Collections.emptyList());

        List<CommunityAdminDTO> admins = platformAdminService.getAllCommunityAdmins();

        assertNotNull(admins);
        assertEquals(1, admins.size());
        assertEquals("kiran_admin", admins.get(0).getUsername());
        assertEquals("Palm Grove Heights", admins.get(0).getApartmentName());
        assertEquals("ACTIVE", admins.get(0).getStatus());
    }

    @Test
    public void testCreateCommunityAdmin() {
        CreateCommunityAdminRequest req = new CreateCommunityAdminRequest();
        req.setUsername("new_admin");
        req.setPassword("pass123");
        req.setEmail("new@hydrotrack.com");
        req.setFullName("New Admin");
        req.setApartmentName("Sunrise Towers");
        req.setApartmentAddress("Whitefield");
        req.setTotalFlats(30);

        when(userRepository.existsByUsername("new_admin")).thenReturn(false);
        when(userRepository.existsByEmail("new@hydrotrack.com")).thenReturn(false);
        when(passwordEncoder.encode("pass123")).thenReturn("encoded");
        when(userRepository.save(any(User.class))).thenAnswer(i -> {
            User u = i.getArgument(0);
            u.setId(20L);
            return u;
        });

        Apartment newApt = new Apartment();
        newApt.setId(200L);
        newApt.setName("Sunrise Towers");
        when(apartmentRepository.save(any(Apartment.class))).thenReturn(newApt);
        when(apartmentRepository.findByAdminId(20L)).thenReturn(Collections.singletonList(newApt));
        when(householdRepository.findByApartmentId(200L)).thenReturn(Collections.emptyList());
        when(billRepository.findByHouseholdApartmentId(200L)).thenReturn(Collections.emptyList());

        CommunityAdminDTO created = platformAdminService.createCommunityAdmin(req);

        assertNotNull(created);
        assertEquals(20L, created.getId());
        assertEquals("new_admin", created.getUsername());
        assertEquals("Sunrise Towers", created.getApartmentName());
        verify(userRepository, times(1)).save(any(User.class));
        verify(apartmentRepository, times(1)).save(any(Apartment.class));
    }

    @Test
    public void testUpdateCommunityAdminStatus() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(communityAdmin));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(apartmentRepository.findByAdminId(10L)).thenReturn(Collections.singletonList(apartment));
        when(householdRepository.findByApartmentId(100L)).thenReturn(Collections.emptyList());
        when(billRepository.findByHouseholdApartmentId(100L)).thenReturn(Collections.emptyList());

        CommunityAdminDTO updated = platformAdminService.updateCommunityAdminStatus(10L, "SUSPENDED");

        assertNotNull(updated);
        assertEquals("SUSPENDED", updated.getStatus());
    }

    @Test
    public void testDeleteCommunityAdmin() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(communityAdmin));
        when(apartmentRepository.findByAdminId(10L)).thenReturn(Collections.singletonList(apartment));

        platformAdminService.deleteCommunityAdmin(10L);

        assertNull(apartment.getAdmin());
        assertEquals("INACTIVE", communityAdmin.getStatus());
        verify(apartmentRepository, times(1)).save(apartment);
        verify(userRepository, times(1)).save(communityAdmin);
    }
}
