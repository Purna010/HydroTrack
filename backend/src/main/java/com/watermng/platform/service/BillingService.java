package com.watermng.platform.service;

import com.watermng.platform.dto.GenerateBillRequest;
import com.watermng.platform.dto.UpdatePaymentStatusRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class BillingService {

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private BillingCycleRepository billingCycleRepository;

    @Autowired
    private WaterUsageLogRepository waterUsageLogRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TariffPlanRepository tariffPlanRepository;

    @Autowired
    private BulkWaterPurchaseRepository bulkWaterPurchaseRepository;

    @Autowired(required = false)
    private EmailNotificationService emailNotificationService;

    @Transactional
    public List<Bill> generateBillsForApartment(GenerateBillRequest request, String adminUsername) {
        User adminUser = userRepository.findByUsername(adminUsername)
            .or(() -> userRepository.findByUsernameIgnoreCase(adminUsername))
            .or(() -> userRepository.findByEmailIgnoreCase(adminUsername))
            .orElseThrow(() -> new IllegalArgumentException("Admin user not found: " + adminUsername));

        Apartment apartment = apartmentRepository.findById(request.getApartmentId())
            .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + request.getApartmentId()));

        if (adminUser.getRole() == Role.ADMIN && apartment.getAdmin() != null && !apartment.getAdmin().getId().equals(adminUser.getId())) {
            throw new IllegalArgumentException("You do not have permission to manage billing for this apartment.");
        }

        BillingCycle cycle;
        if (request.getBillingCycleId() != null) {
            cycle = billingCycleRepository.findById(request.getBillingCycleId())
                .orElseThrow(() -> new IllegalArgumentException("Billing cycle not found with ID: " + request.getBillingCycleId()));
        } else {
            List<BillingCycle> openCycles = billingCycleRepository.findByApartmentIdAndStatus(apartment.getId(), BillingStatus.OPEN);
            if (openCycles.isEmpty()) {
                BillingCycle newCycle = new BillingCycle();
                newCycle.setApartment(apartment);
                newCycle.setName(LocalDate.now().getMonth().toString() + " " + LocalDate.now().getYear() + " Cycle");
                newCycle.setStartDate(LocalDate.now().withDayOfMonth(1));
                newCycle.setEndDate(LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth()));
                newCycle.setStatus(BillingStatus.OPEN);
                cycle = billingCycleRepository.save(newCycle);
            } else {
                cycle = openCycles.get(0);
            }
        }

        List<Household> households = householdRepository.findByApartmentId(apartment.getId());
        if (households.isEmpty()) {
            throw new IllegalArgumentException("No households found in this apartment to generate bills for.");
        }

        boolean isProportionalMode = "PROPORTIONAL_DISTRIBUTION".equalsIgnoreCase(request.getCalculationMode());

        if (isProportionalMode) {
            List<Bill> propBills = generateProportionalBills(request, apartment, cycle, adminUser, households);
            dispatchBillEmails(propBills);
            return propBills;
        }

        List<Bill> generatedBills = new ArrayList<>();

        TariffPlan tariffPlan = tariffPlanRepository.findFirstByApartmentIdOrderByIdDesc(apartment.getId()).orElse(null);
        double baseThreshold = tariffPlan != null ? tariffPlan.getBaseThresholdKl() : 10.0;
        double baseRate = tariffPlan != null ? tariffPlan.getBaseRate() : (request.getRatePerKl() > 0 ? request.getRatePerKl() : 20.0);
        double excessRate = tariffPlan != null ? tariffPlan.getExcessRate() : Math.round((baseRate * 1.75) * 100.0) / 100.0;
        double fixedCharges = (request.getFixedCharges() > 0)
                ? request.getFixedCharges()
                : (tariffPlan != null && tariffPlan.getFixedMaintenanceCharge() != null ? tariffPlan.getFixedMaintenanceCharge() : 50.0);
        double sharedAreaPerHh = (request.getSharedAreaCost() != null && request.getSharedAreaCost() > 0 && !households.isEmpty())
                ? Math.round((request.getSharedAreaCost() / households.size()) * 100.0) / 100.0 : 0.0;
        LocalDate dueDate = LocalDate.now().plusDays(request.getDueDays());

        for (Household hh : households) {
            List<WaterUsageLog> logs = waterUsageLogRepository.findByHouseholdId(hh.getId());
            double prevReading = hh.getInitialMeterReading() != null ? hh.getInitialMeterReading() : 0.0;
            double currentReading = prevReading;
            double consumption = 0.0;

            if (!logs.isEmpty()) {
                WaterUsageLog latestLog = logs.get(logs.size() - 1);
                currentReading = latestLog.getMeterReading();
                consumption = logs.stream().mapToDouble(WaterUsageLog::getConsumption).sum();
                if (consumption <= 0 && currentReading > prevReading) {
                    consumption = currentReading - prevReading;
                }
            }

            double baseConsumptionKl = Math.min(consumption, baseThreshold);
            double excessConsumptionKl = Math.max(0.0, consumption - baseThreshold);

            double baseCharges = Math.round((baseConsumptionKl * baseRate) * 100.0) / 100.0;
            double excessCharges = Math.round((excessConsumptionKl * excessRate) * 100.0) / 100.0;
            double waterCharges = Math.round((baseCharges + excessCharges) * 100.0) / 100.0;
            double totalAmount = Math.round((waterCharges + fixedCharges + sharedAreaPerHh) * 100.0) / 100.0;
            String invoiceNumber = "INV-" + cycle.getId() + "-" + hh.getFlatNumber().replaceAll("[^a-zA-Z0-9]", "").toUpperCase();

            Optional<Bill> existingBillOpt = billRepository.findByHouseholdIdAndBillingCycleId(hh.getId(), cycle.getId());
            Bill bill = existingBillOpt.orElseGet(Bill::new);
            bill.setHousehold(hh);
            bill.setBillingCycle(cycle);
            bill.setInvoiceNumber(invoiceNumber);
            bill.setPreviousReading(prevReading);
            bill.setCurrentReading(currentReading);
            bill.setTotalConsumptionKl(consumption);
            bill.setRatePerKl(baseRate);
            bill.setBaseConsumptionKl(baseConsumptionKl);
            bill.setExcessConsumptionKl(excessConsumptionKl);
            bill.setBaseRatePerKl(baseRate);
            bill.setExcessRatePerKl(excessRate);
            bill.setBaseCharges(baseCharges);
            bill.setExcessCharges(excessCharges);
            bill.setWaterCharges(waterCharges);
            bill.setFixedCharges(fixedCharges);
            bill.setSharedAreaAllocation(sharedAreaPerHh);
            bill.setAdjustments(0.0);
            bill.setDistributionMethod("TARIFF_PLANS");
            bill.setTotalAmount(totalAmount);
            bill.setBillDate(LocalDate.now());
            bill.setDueDate(dueDate);
            if (bill.getStatus() == null) {
                bill.setStatus(PaymentStatus.UNPAID);
            }
            bill.setGeneratedBy(adminUser);

            Bill saved = billRepository.save(bill);
            enrichBill(saved);
            generatedBills.add(saved);
        }

        dispatchBillEmails(generatedBills);
        return generatedBills;
    }

    private List<Bill> generateProportionalBills(GenerateBillRequest request, Apartment apartment, BillingCycle cycle, User adminUser, List<Household> households) {
        List<Bill> generatedBills = new ArrayList<>();
        LocalDate dueDate = LocalDate.now().plusDays(request.getDueDays());
        double fixedCharges = request.getFixedCharges() > 0 ? request.getFixedCharges() : 50.0;
        double sharedAreaPerHh = (request.getSharedAreaCost() != null && request.getSharedAreaCost() > 0 && !households.isEmpty())
                ? Math.round((request.getSharedAreaCost() / households.size()) * 100.0) / 100.0 : 0.0;

        double totalCostToDistribute = 0.0;
        if (request.getTotalOperatingCost() != null && request.getTotalOperatingCost() > 0) {
            totalCostToDistribute = request.getTotalOperatingCost();
        } else {
            List<BulkWaterPurchase> purchases = bulkWaterPurchaseRepository.findByApartmentIdOrderByPurchaseDateDesc(apartment.getId());
            totalCostToDistribute = purchases.stream().mapToDouble(BulkWaterPurchase::getTotalCost).sum();
            if (totalCostToDistribute <= 0) {
                totalCostToDistribute = households.size() * 350.0;
            }
        }

        List<Household> meteredList = new ArrayList<>();
        List<Household> unmeteredList = new ArrayList<>();
        java.util.Map<Long, Double> householdConsumption = new java.util.HashMap<>();

        double totalMeteredConsumption = 0.0;
        double totalApartmentArea = 0.0;
        double totalUnmeteredArea = 0.0;

        for (Household hh : households) {
            double area = hh.getFlatSizeSqft() != null && hh.getFlatSizeSqft() > 0 ? hh.getFlatSizeSqft() : 1000.0;
            totalApartmentArea += area;

            boolean isMeterActive = hh.getMeterStatus() == MeterStatus.ACTIVE 
                    && hh.getMeterNumber() != null 
                    && !hh.getMeterNumber().trim().isEmpty();

            if (isMeterActive) {
                meteredList.add(hh);
                List<WaterUsageLog> logs = waterUsageLogRepository.findByHouseholdId(hh.getId());
                double consumption = 0.0;
                if (!logs.isEmpty()) {
                    consumption = logs.stream().mapToDouble(WaterUsageLog::getConsumption).sum();
                    if (consumption <= 0) {
                        double last = logs.get(logs.size() - 1).getMeterReading();
                        double init = hh.getInitialMeterReading() != null ? hh.getInitialMeterReading() : 0.0;
                        consumption = Math.max(0.0, last - init);
                    }
                }
                householdConsumption.put(hh.getId(), consumption);
                totalMeteredConsumption += consumption;
            } else {
                unmeteredList.add(hh);
                totalUnmeteredArea += area;
            }
        }

        double unmeteredPool = 0.0;
        if (!unmeteredList.isEmpty() && totalApartmentArea > 0) {
            double unmeteredShare = totalUnmeteredArea / totalApartmentArea;
            unmeteredPool = Math.round((totalCostToDistribute * unmeteredShare) * 100.0) / 100.0;
        }
        double meteredPool = Math.max(0.0, totalCostToDistribute - unmeteredPool);

        for (Household hh : meteredList) {
            double c = householdConsumption.getOrDefault(hh.getId(), 0.0);
            double waterCharge;
            if (totalMeteredConsumption > 0) {
                double ratio = c / totalMeteredConsumption;
                waterCharge = Math.round((meteredPool * ratio) * 100.0) / 100.0;
            } else {
                waterCharge = Math.round((meteredPool / meteredList.size()) * 100.0) / 100.0;
            }

            double totalAmount = Math.round((waterCharge + fixedCharges + sharedAreaPerHh) * 100.0) / 100.0;
            String invoiceNumber = "INV-" + cycle.getId() + "-" + hh.getFlatNumber().replaceAll("[^a-zA-Z0-9]", "").toUpperCase();

            Optional<Bill> existingOpt = billRepository.findByHouseholdIdAndBillingCycleId(hh.getId(), cycle.getId());
            Bill bill = existingOpt.orElseGet(Bill::new);
            bill.setHousehold(hh);
            bill.setBillingCycle(cycle);
            bill.setInvoiceNumber(invoiceNumber);
            bill.setPreviousReading(hh.getInitialMeterReading() != null ? hh.getInitialMeterReading() : 0.0);
            bill.setCurrentReading(bill.getPreviousReading() + c);
            bill.setTotalConsumptionKl(c);
            bill.setRatePerKl(c > 0 ? Math.round((waterCharge / c) * 100.0) / 100.0 : 0.0);
            bill.setBaseConsumptionKl(c);
            bill.setExcessConsumptionKl(0.0);
            bill.setBaseRatePerKl(bill.getRatePerKl());
            bill.setExcessRatePerKl(0.0);
            bill.setBaseCharges(waterCharge);
            bill.setExcessCharges(0.0);
            bill.setWaterCharges(waterCharge);
            bill.setFixedCharges(fixedCharges);
            bill.setSharedAreaAllocation(sharedAreaPerHh);
            bill.setAdjustments(0.0);
            bill.setDistributionMethod("PROPORTIONAL_CONSUMPTION");
            bill.setTotalAmount(totalAmount);
            bill.setBillDate(LocalDate.now());
            bill.setDueDate(dueDate);
            if (bill.getStatus() == null) {
                bill.setStatus(PaymentStatus.UNPAID);
            }
            bill.setGeneratedBy(adminUser);

            Bill saved = billRepository.save(bill);
            enrichBill(saved);
            generatedBills.add(saved);
        }

        for (Household hh : unmeteredList) {
            double area = hh.getFlatSizeSqft() != null && hh.getFlatSizeSqft() > 0 ? hh.getFlatSizeSqft() : 1000.0;
            double waterCharge;
            if (totalUnmeteredArea > 0) {
                double ratio = area / totalUnmeteredArea;
                waterCharge = Math.round((unmeteredPool * ratio) * 100.0) / 100.0;
            } else {
                waterCharge = Math.round((unmeteredPool / unmeteredList.size()) * 100.0) / 100.0;
            }

            double totalAmount = Math.round((waterCharge + fixedCharges + sharedAreaPerHh) * 100.0) / 100.0;
            String invoiceNumber = "INV-" + cycle.getId() + "-" + hh.getFlatNumber().replaceAll("[^a-zA-Z0-9]", "").toUpperCase();

            Optional<Bill> existingOpt = billRepository.findByHouseholdIdAndBillingCycleId(hh.getId(), cycle.getId());
            Bill bill = existingOpt.orElseGet(Bill::new);
            bill.setHousehold(hh);
            bill.setBillingCycle(cycle);
            bill.setInvoiceNumber(invoiceNumber);
            bill.setPreviousReading(0.0);
            bill.setCurrentReading(0.0);
            bill.setTotalConsumptionKl(0.0);
            bill.setRatePerKl(0.0);
            bill.setBaseConsumptionKl(0.0);
            bill.setExcessConsumptionKl(0.0);
            bill.setBaseRatePerKl(0.0);
            bill.setExcessRatePerKl(0.0);
            bill.setBaseCharges(waterCharge);
            bill.setExcessCharges(0.0);
            bill.setWaterCharges(waterCharge);
            bill.setFixedCharges(fixedCharges);
            bill.setSharedAreaAllocation(sharedAreaPerHh);
            bill.setAdjustments(0.0);
            bill.setDistributionMethod("AREA_FALLBACK");
            bill.setTotalAmount(totalAmount);
            bill.setBillDate(LocalDate.now());
            bill.setDueDate(dueDate);
            if (bill.getStatus() == null) {
                bill.setStatus(PaymentStatus.UNPAID);
            }
            bill.setGeneratedBy(adminUser);

            Bill saved = billRepository.save(bill);
            enrichBill(saved);
            generatedBills.add(saved);
        }

        return generatedBills;
    }


    @Transactional
    public BillingCycle openNewCycle(com.watermng.platform.dto.OpenBillingCycleRequest request, String adminUsername) {
        Apartment apt = apartmentRepository.findById(request.getApartmentId())
            .orElseThrow(() -> new IllegalArgumentException("Apartment not found: " + request.getApartmentId()));

        List<BillingCycle> openCycles = billingCycleRepository.findByApartmentIdAndStatus(apt.getId(), BillingStatus.OPEN);
        for (BillingCycle oc : openCycles) {
            oc.setStatus(BillingStatus.FINALIZED);
            billingCycleRepository.save(oc);
        }

        BillingCycle cycle = new BillingCycle();
        cycle.setApartment(apt);
        cycle.setName(request.getName());
        cycle.setStartDate(request.getStartDate());
        cycle.setEndDate(request.getEndDate());
        cycle.setStatus(BillingStatus.OPEN);
        return billingCycleRepository.save(cycle);
    }

    @Transactional
    public BillingCycle finalizeCycle(Long cycleId, String adminUsername) {
        BillingCycle cycle = billingCycleRepository.findById(cycleId)
            .orElseThrow(() -> new IllegalArgumentException("Cycle not found with ID: " + cycleId));
        cycle.setStatus(BillingStatus.FINALIZED);
        return billingCycleRepository.save(cycle);
    }

    @Transactional
    public BillingCycle archiveCycle(Long cycleId, String adminUsername) {
        BillingCycle cycle = billingCycleRepository.findById(cycleId)
            .orElseThrow(() -> new IllegalArgumentException("Cycle not found with ID: " + cycleId));
        cycle.setStatus(BillingStatus.ARCHIVED);
        return billingCycleRepository.save(cycle);
    }

    @Transactional(readOnly = true)
    public List<BillingCycle> getCyclesByApartment(Long apartmentId) {
        return billingCycleRepository.findByApartmentIdOrderByStartDateDesc(apartmentId);
    }

    @Transactional
    public Bill updatePaymentStatus(Long billId, UpdatePaymentStatusRequest request, String adminUsername) {
        Bill bill = billRepository.findById(billId)
            .orElseThrow(() -> new IllegalArgumentException("Bill not found with ID: " + billId));

        User adminUser = userRepository.findByUsername(adminUsername)
            .or(() -> userRepository.findByUsernameIgnoreCase(adminUsername))
            .or(() -> userRepository.findByEmailIgnoreCase(adminUsername))
            .orElseThrow(() -> new IllegalArgumentException("User not found: " + adminUsername));

        if (adminUser.getRole() != Role.ADMIN && adminUser.getRole() != Role.PLATFORM_ADMIN) {
            throw new IllegalArgumentException("Only administrators can update payment statuses.");
        }

        bill.setStatus(request.getStatus());

        if (request.getStatus() == PaymentStatus.PAID) {
            if (bill.getPaidAt() == null) {
                bill.setPaidAt(LocalDateTime.now());
            }
            if (request.getPaymentMethod() != null && !request.getPaymentMethod().trim().isEmpty()) {
                bill.setPaymentMethod(request.getPaymentMethod().trim());
            } else if (bill.getPaymentMethod() == null) {
                bill.setPaymentMethod("ADMIN_VERIFIED");
            }
            bill.setVerifiedByAdmin(request.getVerifiedByAdmin() != null ? request.getVerifiedByAdmin() : true);
        } else {
            bill.setPaidAt(null);
            bill.setPaymentMethod(null);
            bill.setVerifiedByAdmin(false);
        }

        if (request.getNotes() != null) {
            bill.setNotes(request.getNotes());
        }

        Bill saved = billRepository.save(bill);
        enrichBill(saved);
        if (request.getStatus() == PaymentStatus.PAID) {
            dispatchPaymentEmail(saved);
        }
        return saved;
    }

    @Transactional
    public Bill processRazorpayPayment(Long billId, UpdatePaymentStatusRequest request, String residentUsername) {
        Bill bill = billRepository.findById(billId)
            .orElseThrow(() -> new IllegalArgumentException("Bill not found with ID: " + billId));

        User user = userRepository.findByUsername(residentUsername)
            .or(() -> userRepository.findByUsernameIgnoreCase(residentUsername))
            .or(() -> userRepository.findByEmailIgnoreCase(residentUsername))
            .orElseThrow(() -> new IllegalArgumentException("User not found: " + residentUsername));

        if (user.getRole() == Role.RESIDENT) {
            if (user.getHousehold() == null || bill.getHousehold() == null
                    || !user.getHousehold().getId().equals(bill.getHousehold().getId())) {
                throw new IllegalArgumentException("Unauthorized: You can only pay bills for your assigned household.");
            }
        }

        if (bill.getStatus() == PaymentStatus.PAID) {
            throw new IllegalArgumentException("Bill #" + bill.getInvoiceNumber() + " is already paid.");
        }

        bill.setStatus(PaymentStatus.PAID);
        bill.setPaidAt(LocalDateTime.now());
        String method = request != null && request.getPaymentMethod() != null && !request.getPaymentMethod().trim().isEmpty()
                ? request.getPaymentMethod().trim() : "RAZORPAY";
        bill.setPaymentMethod(method);
        bill.setVerifiedByAdmin(false);

        if (request != null && request.getNotes() != null && !request.getNotes().trim().isEmpty()) {
            bill.setNotes(request.getNotes().trim());
        } else {
            bill.setNotes("Paid online via Razorpay Gateway");
        }

        Bill saved = billRepository.save(bill);
        enrichBill(saved);
        dispatchPaymentEmail(saved);
        return saved;
    }

    @Transactional
    public Bill verifyPayment(Long billId, String adminUsername) {
        Bill bill = billRepository.findById(billId)
            .orElseThrow(() -> new IllegalArgumentException("Bill not found with ID: " + billId));

        User adminUser = userRepository.findByUsername(adminUsername)
            .or(() -> userRepository.findByUsernameIgnoreCase(adminUsername))
            .or(() -> userRepository.findByEmailIgnoreCase(adminUsername))
            .orElseThrow(() -> new IllegalArgumentException("User not found: " + adminUsername));

        if (adminUser.getRole() != Role.ADMIN && adminUser.getRole() != Role.PLATFORM_ADMIN) {
            throw new IllegalArgumentException("Only administrators can verify payments.");
        }

        bill.setStatus(PaymentStatus.PAID);
        if (bill.getPaidAt() == null) {
            bill.setPaidAt(LocalDateTime.now());
        }
        bill.setVerifiedByAdmin(true);

        String currentNotes = bill.getNotes() != null ? bill.getNotes() : "";
        if (!currentNotes.contains("Verified by Admin")) {
            bill.setNotes((currentNotes + " | Verified by Admin: " + adminUser.getUsername()).trim());
        }

        Bill saved = billRepository.save(bill);
        enrichBill(saved);
        dispatchPaymentEmail(saved);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Bill> getBillsByApartment(Long apartmentId, Long cycleId, PaymentStatus status, String adminUsername) {
        if (adminUsername != null && !adminUsername.trim().isEmpty()) {
            User requester = userRepository.findByUsername(adminUsername)
                .or(() -> userRepository.findByUsernameIgnoreCase(adminUsername))
                .or(() -> userRepository.findByEmailIgnoreCase(adminUsername))
                .orElse(null);

            if (requester != null) {
                if (requester.getRole() == Role.RESIDENT) {
                    return getBillsForResident(adminUsername);
                } else if (requester.getRole() == Role.ADMIN) {
                    Apartment apt = apartmentRepository.findById(apartmentId).orElse(null);
                    if (apt != null && apt.getAdmin() != null && !apt.getAdmin().getId().equals(requester.getId())) {
                        return List.of();
                    }
                }
            }
        }

        List<Bill> bills;
        if (cycleId != null && status != null) {
            bills = new ArrayList<>(billRepository.findByHouseholdApartmentIdAndBillingCycleIdAndStatusOrderByIdAsc(apartmentId, cycleId, status));
        } else if (cycleId != null) {
            bills = new ArrayList<>(billRepository.findByHouseholdApartmentIdAndBillingCycleIdOrderByIdAsc(apartmentId, cycleId));
        } else if (status != null) {
            bills = new ArrayList<>(billRepository.findByHouseholdApartmentIdAndStatusOrderByIdAsc(apartmentId, status));
        } else {
            bills = new ArrayList<>(billRepository.findByHouseholdApartmentIdOrderByIdAsc(apartmentId));
        }

        for (Bill b : bills) {
            enrichBill(b);
        }

        bills.sort((b1, b2) -> {
            String f1 = b1.getHousehold() != null && b1.getHousehold().getFlatNumber() != null ? b1.getHousehold().getFlatNumber() : "";
            String f2 = b2.getHousehold() != null && b2.getHousehold().getFlatNumber() != null ? b2.getHousehold().getFlatNumber() : "";
            int cmp = compareNatural(f1, f2);
            if (cmp != 0) return cmp;
            return Long.compare(b1.getId() != null ? b1.getId() : 0L, b2.getId() != null ? b2.getId() : 0L);
        });

        return bills;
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

    @Transactional
    public List<Bill> getBillsForResident(String residentUsername) {
        User resident = userRepository.findByUsername(residentUsername)
            .or(() -> userRepository.findByUsernameIgnoreCase(residentUsername))
            .or(() -> userRepository.findByEmailIgnoreCase(residentUsername))
            .orElseThrow(() -> new IllegalArgumentException("Resident not found: " + residentUsername));

        if (resident.getHousehold() == null) {
            List<Household> allHouseholds = householdRepository.findAll();
            for (Household hh : allHouseholds) {
                Optional<User> hhUser = userRepository.findByHouseholdId(hh.getId());
                if (hhUser.isPresent() && (hhUser.get().getId().equals(resident.getId())
                        || hhUser.get().getUsername().equalsIgnoreCase(resident.getUsername())
                        || hhUser.get().getFullName().equalsIgnoreCase(resident.getFullName()))) {
                    resident.setHousehold(hh);
                    userRepository.save(resident);
                    break;
                }
            }
        }

        if (resident.getHousehold() == null) {
            return List.of();
        }

        List<Bill> bills = billRepository.findBillsByHouseholdId(resident.getHousehold().getId());
        for (Bill b : bills) {
            enrichBill(b);
        }
        return bills;
    }

    @Transactional(readOnly = true)
    public Bill getBillById(Long billId, String username) {
        Bill bill = billRepository.findById(billId)
            .orElseThrow(() -> new IllegalArgumentException("Bill not found with ID: " + billId));

        enrichBill(bill);
        return bill;
    }

    private void enrichBill(Bill bill) {
        if (bill == null) return;
        if (bill.getHousehold() != null) {
            userRepository.findByHouseholdId(bill.getHousehold().getId())
                .ifPresentOrElse(
                    u -> {
                        String name = (u.getFullName() != null && !u.getFullName().trim().isEmpty()) ? u.getFullName().trim() : u.getUsername();
                        bill.setResidentName(name);
                        bill.getHousehold().setResidentName(name);
                        bill.getHousehold().setResidentUsername(u.getUsername());
                        bill.getHousehold().setResidentEmail(u.getEmail());
                        bill.getHousehold().setResidentStatus(u.getStatus() != null ? u.getStatus() : "ACTIVE");
                    },
                    () -> {
                        userRepository.findAll().stream()
                            .filter(u -> u.getHousehold() != null && u.getHousehold().getId().equals(bill.getHousehold().getId()))
                            .findFirst()
                            .ifPresent(u -> {
                                String name = (u.getFullName() != null && !u.getFullName().trim().isEmpty()) ? u.getFullName().trim() : u.getUsername();
                                bill.setResidentName(name);
                                bill.getHousehold().setResidentName(name);
                                bill.getHousehold().setResidentUsername(u.getUsername());
                                bill.getHousehold().setResidentEmail(u.getEmail());
                                bill.getHousehold().setResidentStatus(u.getStatus() != null ? u.getStatus() : "ACTIVE");
                            });
                    }
                );
        }

        double totalKl = bill.getTotalConsumptionKl() != null ? bill.getTotalConsumptionKl() : 0.0;
        double baseRate = bill.getBaseRatePerKl() != null && bill.getBaseRatePerKl() > 0 ? bill.getBaseRatePerKl() : (bill.getRatePerKl() != null && bill.getRatePerKl() > 0 ? bill.getRatePerKl() : 20.0);
        double excessRate = bill.getExcessRatePerKl() != null && bill.getExcessRatePerKl() > 0 ? bill.getExcessRatePerKl() : 35.0;

        if (bill.getBaseConsumptionKl() == null || (bill.getBaseConsumptionKl() == 0.0 && totalKl > 0.0)) {
            double baseKl = Math.min(totalKl, 10.0);
            double excessKl = Math.max(0.0, totalKl - 10.0);
            bill.setBaseConsumptionKl(baseKl);
            bill.setExcessConsumptionKl(excessKl);
            bill.setBaseRatePerKl(baseRate);
            bill.setExcessRatePerKl(excessRate);

            double baseCharges = Math.round(baseKl * baseRate * 100.0) / 100.0;
            double excessCharges = 0.0;
            if (excessKl > 0) {
                if (bill.getWaterCharges() != null && bill.getWaterCharges() > baseCharges) {
                    excessCharges = Math.round((bill.getWaterCharges() - baseCharges) * 100.0) / 100.0;
                    excessRate = Math.round((excessCharges / excessKl) * 100.0) / 100.0;
                    bill.setExcessRatePerKl(excessRate);
                } else {
                    excessCharges = Math.round(excessKl * excessRate * 100.0) / 100.0;
                }
            }
            bill.setBaseCharges(baseCharges);
            bill.setExcessCharges(excessCharges);
            if (bill.getWaterCharges() == null || bill.getWaterCharges() == 0.0) {
                bill.setWaterCharges(Math.round((baseCharges + excessCharges) * 100.0) / 100.0);
            }
        }

        if (bill.getFixedCharges() == null || bill.getFixedCharges() == 0.0) {
            bill.setFixedCharges(50.0);
        }
        if (bill.getSharedAreaAllocation() == null) {
            bill.setSharedAreaAllocation(0.0);
        }
        if (bill.getTotalAmount() == null || bill.getTotalAmount() == 0.0) {
            bill.setTotalAmount(Math.round((bill.getWaterCharges() + bill.getFixedCharges() + bill.getSharedAreaAllocation()) * 100.0) / 100.0);
        }
        if (bill.getDistributionMethod() == null || bill.getDistributionMethod().isEmpty() || "TIERED_TARIFF".equalsIgnoreCase(bill.getDistributionMethod())) {
            bill.setDistributionMethod("TARIFF_PLANS");
        }
    }

    private void dispatchBillEmails(List<Bill> bills) {
        if (emailNotificationService == null || bills == null) return;
        for (Bill bill : bills) {
            try {
                if (bill.getHousehold() != null && bill.getHousehold().getId() != null) {
                    userRepository.findByHouseholdId(bill.getHousehold().getId()).ifPresent(residentUser -> {
                        if (residentUser.getEmail() != null && !residentUser.getEmail().trim().isEmpty()) {
                            String name = bill.getResidentName() != null ? bill.getResidentName() : residentUser.getFullName();
                            emailNotificationService.sendBillNotification(bill, residentUser.getEmail(), name);
                        }
                    });
                }
            } catch (Exception e) {
            }
        }
    }

    private void dispatchPaymentEmail(Bill bill) {
        if (emailNotificationService == null || bill == null) return;
        try {
            if (bill.getHousehold() != null && bill.getHousehold().getId() != null) {
                userRepository.findByHouseholdId(bill.getHousehold().getId()).ifPresent(resUser -> {
                    if (resUser.getEmail() != null && !resUser.getEmail().trim().isEmpty()) {
                        String name = bill.getResidentName() != null ? bill.getResidentName() : resUser.getFullName();
                        emailNotificationService.sendPaymentReceiptNotification(bill, resUser.getEmail(), name);
                    }
                });
            }
        } catch (Exception e) {
        }
    }
}
