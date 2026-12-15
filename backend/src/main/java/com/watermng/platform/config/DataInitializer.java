package com.watermng.platform.config;

import com.watermng.platform.dto.OnboardResidentRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import com.watermng.platform.service.AdminOnboardingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Component
@Transactional
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AdminOnboardingService adminOnboardingService;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private BillingCycleRepository billingCycleRepository;

    @Autowired
    private WaterUsageLogRepository waterUsageLogRepository;

    @Autowired
    private TariffPlanRepository tariffPlanRepository;

    @Autowired
    private BulkWaterPurchaseRepository bulkWaterPurchaseRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        boolean needsInit = userRepository.count() == 0 || apartmentRepository.count() == 0;
        if (!needsInit) {
            System.out.println("Database already contains initialized admin-scoped data.");
            ensurePlatformAdminExists();
            ensureTariffPlansAndPurchasesExist();
            ensureSripurnaResidentExists();
            ensureBillsAreProperlyDistributed();
            return;
        }

        System.out.println("Initializing clean admin-scoped database setup...");
        waterUsageLogRepository.deleteAllInBatch();
        billingCycleRepository.deleteAllInBatch();
        userRepository.deleteAllInBatch();
        householdRepository.deleteAllInBatch();
        apartmentRepository.deleteAllInBatch();
        tariffPlanRepository.deleteAllInBatch();
        System.out.println("Database clean up completed.");

        ensurePlatformAdminExists();

        User admin = new User();
        admin.setUsername("admin");
        admin.setPassword(passwordEncoder.encode("adminpassword"));
        admin.setEmail("admin@hydrotrack.com");
        admin.setFullName("Demo Admin");
        admin.setRole(Role.PLATFORM_ADMIN);
        admin.setStatus("ACTIVE");
        userRepository.save(admin);

        User harish = new User();
        harish.setUsername("Harish Pillai");
        harish.setPassword(passwordEncoder.encode("password123"));
        harish.setEmail("harish.pillai@gmail.com");
        harish.setFullName("Harish Pillai");
        harish.setRole(Role.ADMIN);
        userRepository.save(harish);
        System.out.println("Seeded Admin: Harish Pillai");

        User ritu = new User();
        ritu.setUsername("Ritu Rathore");
        ritu.setPassword(passwordEncoder.encode("password123"));
        ritu.setEmail("ritu.rathore@yahoo.com");
        ritu.setFullName("Ritu Rathore");
        ritu.setRole(Role.ADMIN);
        userRepository.save(ritu);
        System.out.println("Seeded Admin: Ritu Rathore");

        String[][] spData = {
            {"Aarav Sharma", "aarav.sharma@example.com"},
            {"Priya Venkatesh", "priya.venkat@outlook.com"},
            {"Rohan Deshmukh", "rohan.desh@yahoo.com"},
            {"Ananya Mukherjee", "ananya.mukh88@gmail.com"},
            {"Kavya Nair", "kavya.nair@icloud.com"},
            {"Vikram Singhania", "v.singhania@rediffmail.com"},
            {"Sneha Kulkarni", "sneha.kulkarni@gmail.com"},
            {"Aditya Verma", "aditya.verma01@gmail.com"},
            {"Meera Patel", "meera.patel95@gmail.com"},
            {"Arjun Nambiar", "arjun.nambiar@protonmail.com"},
            {"Divya Ranganathan", "divya.ranga@gmail.com"},
            {"Manish Tiwari", "manish.tiwari@outlook.com"},
            {"Pooja Hegde", "pooja.hegde87@gmail.com"},
            {"Rahul Chawla", "rahul.chawla@gmail.com"}
        };

        for (int i = 0; i < spData.length; i++) {
            OnboardResidentRequest req = new OnboardResidentRequest();
            req.setName(spData[i][0]);
            req.setApartmentName("SP Apartments");
            String flatNum = "SP-" + (101 + i);
            req.setFlatNumber(flatNum);
            req.setMeterNumber("MTR-" + flatNum);
            req.setPassword("password123");
            req.setEmail(spData[i][1]);
            adminOnboardingService.onboardResident(req, harish.getUsername());
        }
        System.out.println("Successfully onboarded 14 residents for SP Apartments under Harish Pillai.");

        String[][] snData = {
            {"Siddharth Banerjee", "siddharth.b@zoho.com"},
            {"Ishita Gupta", "ishita.gupta11@gmail.com"},
            {"Gaurav Joshi", "gaurav.joshi@yahoo.com"},
            {"Deepika Sundaram", "deepika.sundar@gmail.com"},
            {"Tanmay Roy", "tanmay.roy93@gmail.com"},
            {"Niharika Reddy", "niharika.reddy@gmail.com"},
            {"Karan Malhotra", "karan.malhotra@gmail.com"},
            {"Swati Sengupta", "swati.sengupta@gmail.com"},
            {"Alok Agarwal", "alok.agarwal@hotmail.com"},
            {"Bhavna Chauhan", "bhavna.chauhan@gmail.com"},
            {"Chirag Shetty", "chirag.shetty@gmail.com"},
            {"Varun Bhatia", "varun.bhatia@outlook.com"},
            {"Sunita Rao", "sunita.rao76@gmail.com"},
            {"Kunal Mehta", "kunal.mehta90@gmail.com"}
        };

        for (int i = 0; i < snData.length; i++) {
            OnboardResidentRequest req = new OnboardResidentRequest();
            req.setName(snData[i][0]);
            req.setApartmentName("SN Apartments");
            String flatNum = "SN-" + (101 + i);
            req.setFlatNumber(flatNum);
            req.setMeterNumber("MTR-" + flatNum);
            req.setPassword("password123");
            req.setEmail(snData[i][1]);
            adminOnboardingService.onboardResident(req, ritu.getUsername());
        }
        System.out.println("Successfully onboarded 14 residents for SN Apartments under Ritu Rathore.");

        List<Apartment> apartments = apartmentRepository.findAll();
        for (Apartment apt : apartments) {
            BillingCycle cycle = new BillingCycle();
            cycle.setApartment(apt);
            cycle.setName("August 2026");
            cycle.setStartDate(LocalDate.now().withDayOfMonth(1));
            cycle.setEndDate(LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth()));
            cycle.setStatus(BillingStatus.OPEN);
            billingCycleRepository.save(cycle);
        }
        System.out.println("Successfully opened default billing cycles for SP and SN Apartments.");
        ensureTariffPlansAndPurchasesExist();
    }

    private void ensureTariffPlansAndPurchasesExist() {
        List<Apartment> apartments = apartmentRepository.findAll();
        for (Apartment apt : apartments) {
            if (tariffPlanRepository.findFirstByApartmentIdOrderByIdDesc(apt.getId()).isEmpty()) {
                TariffPlan tp = new TariffPlan();
                tp.setApartment(apt);
                tp.setName("Standard Tiered Slab - " + apt.getName());
                tp.setBaseThresholdKl(10.0);
                tp.setBaseRate(20.0);
                tp.setExcessRate(35.0);
                tp.setFixedMaintenanceCharge(50.0);
                tariffPlanRepository.save(tp);
                System.out.println("Seeded default tiered tariff for: " + apt.getName());
            }

            if (bulkWaterPurchaseRepository.findByApartmentIdOrderByPurchaseDateDesc(apt.getId()).isEmpty()) {
                BulkWaterPurchase p1 = new BulkWaterPurchase();
                p1.setApartment(apt);
                p1.setSourceType(BulkWaterPurchaseSource.TANKER_DELIVERY);
                p1.setVendorName("Cauvery Water Tanker Services");
                p1.setPurchaseDate(LocalDate.now().minusDays(2));
                p1.setVolumeKl(20.0);
                p1.setUnitCostPerKl(30.0);
                p1.setTotalCost(600.0);
                p1.setChallanNumber("TANK-104");
                p1.setPaymentStatus(PaymentStatus.PAID);
                p1.setPaymentMethod("UPI");
                p1.setNotes("Emergency overhead tank refill");
                p1.setRecordedBy(apt.getAdmin());
                bulkWaterPurchaseRepository.save(p1);

                BulkWaterPurchase p2 = new BulkWaterPurchase();
                p2.setApartment(apt);
                p2.setSourceType(BulkWaterPurchaseSource.MUNICIPAL_SUPPLY);
                p2.setVendorName("City Municipal Water Pipeline");
                p2.setPurchaseDate(LocalDate.now().minusDays(4));
                p2.setVolumeKl(45.0);
                p2.setUnitCostPerKl(18.0);
                p2.setTotalCost(810.0);
                p2.setChallanNumber("MUNI-882");
                p2.setPaymentStatus(PaymentStatus.PAID);
                p2.setPaymentMethod("NEFT");
                p2.setNotes("Monthly municipal pipeline intake");
                p2.setRecordedBy(apt.getAdmin());
                bulkWaterPurchaseRepository.save(p2);
                System.out.println("Seeded sample bulk water purchases for: " + apt.getName());
            }
        }
    }

    private void ensurePlatformAdminExists() {
        if (!userRepository.existsByUsername("platform_admin")) {
            User platformAdmin = new User();
            platformAdmin.setUsername("platform_admin");
            platformAdmin.setPassword(passwordEncoder.encode("password123"));
            platformAdmin.setEmail("platform.admin@hydrotrack.com");
            platformAdmin.setFullName("Platform Administrator");
            platformAdmin.setRole(Role.PLATFORM_ADMIN);
            platformAdmin.setStatus("ACTIVE");
            userRepository.save(platformAdmin);
            System.out.println("Seeded Platform Admin: platform_admin");
        } else {
            userRepository.findByUsername("platform_admin").ifPresent(pa -> {
                if (pa.getRole() != Role.PLATFORM_ADMIN) {
                    pa.setRole(Role.PLATFORM_ADMIN);
                    userRepository.save(pa);
                }
            });
        }

        userRepository.findByUsername("admin").ifPresent(adm -> {
            if (adm.getRole() != Role.PLATFORM_ADMIN) {
                adm.setRole(Role.PLATFORM_ADMIN);
                userRepository.save(adm);
            }
        });
    }

    private void ensureSripurnaResidentExists() {
    }


    private void ensureBillsAreProperlyDistributed() {
        List<Bill> bills = billRepository.findAll();
        for (Bill b : bills) {
            double totalKl = b.getTotalConsumptionKl() != null ? b.getTotalConsumptionKl() : 0.0;
            if (b.getBaseConsumptionKl() == null || (b.getBaseConsumptionKl() == 0.0 && totalKl > 0.0)) {
                double baseKl = Math.min(totalKl, 10.0);
                double excessKl = Math.max(0.0, totalKl - 10.0);
                double baseRate = b.getBaseRatePerKl() != null && b.getBaseRatePerKl() > 0 ? b.getBaseRatePerKl() : 20.0;
                double baseCharges = Math.round(baseKl * baseRate * 100.0) / 100.0;
                double excessCharges = 0.0;
                double excessRate = 35.0;
                if (excessKl > 0) {
                    if (b.getWaterCharges() != null && b.getWaterCharges() > baseCharges) {
                        excessCharges = Math.round((b.getWaterCharges() - baseCharges) * 100.0) / 100.0;
                        excessRate = Math.round((excessCharges / excessKl) * 100.0) / 100.0;
                    } else {
                        excessCharges = Math.round(excessKl * excessRate * 100.0) / 100.0;
                    }
                }
                b.setBaseConsumptionKl(baseKl);
                b.setExcessConsumptionKl(excessKl);
                b.setBaseRatePerKl(baseRate);
                b.setExcessRatePerKl(excessRate);
                b.setBaseCharges(baseCharges);
                b.setExcessCharges(excessCharges);
                b.setWaterCharges(Math.round((baseCharges + excessCharges) * 100.0) / 100.0);
                if (b.getFixedCharges() == null || b.getFixedCharges() == 0.0) {
                    b.setFixedCharges(50.0);
                }
                if (b.getSharedAreaAllocation() == null) {
                    b.setSharedAreaAllocation(0.0);
                }
                b.setTotalAmount(Math.round((b.getWaterCharges() + b.getFixedCharges() + b.getSharedAreaAllocation()) * 100.0) / 100.0);
                b.setDistributionMethod("TARIFF_PLANS");
                billRepository.save(b);
            }
        }
    }
}
