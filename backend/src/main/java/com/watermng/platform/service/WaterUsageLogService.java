package com.watermng.platform.service;

import com.watermng.platform.dto.CsvUploadResponse;
import com.watermng.platform.dto.WaterUsageLogRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class WaterUsageLogService {

    @Autowired
    private WaterUsageLogRepository waterUsageLogRepository;

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private BillingCycleRepository billingCycleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Transactional
    public WaterUsageLog addManualReading(Long householdId, WaterUsageLogRequest request, String loggedByUsername) {
        Household household = householdRepository.findById(householdId)
            .orElseThrow(() -> new IllegalArgumentException("Household not found with ID: " + householdId));

        User user = userRepository.findByUsername(loggedByUsername)
            .orElseThrow(() -> new IllegalArgumentException("User not found with username: " + loggedByUsername));

        Long apartmentId = household.getApartment().getId();
        
        // Find or auto-create an open billing cycle for this apartment
        List<BillingCycle> openCycles = billingCycleRepository.findByApartmentIdAndStatus(apartmentId, BillingStatus.OPEN);
        BillingCycle billingCycle;
        if (openCycles.isEmpty()) {
            BillingCycle newCycle = new BillingCycle();
            newCycle.setApartment(household.getApartment());
            newCycle.setName(LocalDate.now().getMonth().toString() + " " + LocalDate.now().getYear() + " Cycle");
            newCycle.setStartDate(LocalDate.now().withDayOfMonth(1));
            newCycle.setEndDate(LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth()));
            newCycle.setStatus(BillingStatus.OPEN);
            billingCycle = billingCycleRepository.save(newCycle);
        } else {
            billingCycle = openCycles.get(0);
        }

        LocalDate readingDate = request.getReadingDate();
        Double newReading = request.getMeterReading();

        // 1. Duplicate detection in database
        if (waterUsageLogRepository.findByHouseholdIdAndReadingDate(householdId, readingDate).isPresent()) {
            throw new IllegalArgumentException("A reading has already been logged for flat " + household.getFlatNumber() + " on date " + readingDate);
        }

        // 2. Calculate consumption
        Optional<WaterUsageLog> lastLogOpt = waterUsageLogRepository.findFirstByHouseholdIdOrderByReadingDateDesc(householdId);
        double previousReading = household.getInitialMeterReading();
        if (lastLogOpt.isPresent()) {
            WaterUsageLog lastLog = lastLogOpt.get();
            previousReading = lastLog.getMeterReading();
            if (readingDate.isBefore(lastLog.getReadingDate())) {
                throw new IllegalArgumentException("Reading date " + readingDate + " must be after the latest logged reading date: " + lastLog.getReadingDate());
            }
        }

        if (newReading < previousReading) {
            throw new IllegalArgumentException("New meter reading (" + newReading + ") cannot be less than the previous reading (" + previousReading + ")");
        }

        double consumption = newReading - previousReading;

        WaterUsageLog log = new WaterUsageLog();
        log.setHousehold(household);
        log.setBillingCycle(billingCycle);
        log.setReadingDate(readingDate);
        log.setMeterReading(newReading);
        log.setConsumption(consumption);
        log.setLoggedBy(user);

        return waterUsageLogRepository.save(log);
    }

    @Transactional
    public CsvUploadResponse uploadBulkCsv(Long apartmentId, MultipartFile file, String loggedByUsername) {
        User user = userRepository.findByUsername(loggedByUsername)
            .orElseThrow(() -> new IllegalArgumentException("User not found with username: " + loggedByUsername));

        // Find or auto-create an open billing cycle for this apartment
        List<BillingCycle> openCycles = billingCycleRepository.findByApartmentIdAndStatus(apartmentId, BillingStatus.OPEN);
        BillingCycle billingCycle;
        if (openCycles.isEmpty()) {
            Apartment apt = apartmentRepository.findById(apartmentId)
                    .orElse(null);
            if (apt == null) {
                return new CsvUploadResponse(0, 1, List.of("Apartment not found with ID: " + apartmentId));
            }
            BillingCycle newCycle = new BillingCycle();
            newCycle.setApartment(apt);
            newCycle.setName(LocalDate.now().getMonth().toString() + " " + LocalDate.now().getYear() + " Cycle");
            newCycle.setStartDate(LocalDate.now().withDayOfMonth(1));
            newCycle.setEndDate(LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth()));
            newCycle.setStatus(BillingStatus.OPEN);
            billingCycle = billingCycleRepository.save(newCycle);
        } else {
            billingCycle = openCycles.get(0);
        }

        int successCount = 0;
        int failureCount = 0;
        List<String> errors = new ArrayList<>();
        List<String> processedKeysInCsv = new ArrayList<>(); // Track duplicates in the CSV itself

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream()))) {
            String header = reader.readLine(); // Read header row
            if (header == null) {
                return new CsvUploadResponse(0, 1, List.of("CSV file is empty"));
            }

            String line;
            int rowNum = 1;
            while ((line = reader.readLine()) != null) {
                rowNum++;
                if (line.trim().isEmpty()) {
                    continue;
                }

                String[] parts = line.split(",");
                if (parts.length < 3) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Invalid column count. Expected 3 (flatNumber,readingDate,meterReading)");
                    continue;
                }

                String flatNumber = parts[0].trim();
                String readingDateStr = parts[1].trim();
                String meterReadingStr = parts[2].trim();

                // Validation & Parsing
                LocalDate readingDate;
                try {
                    readingDate = LocalDate.parse(readingDateStr);
                } catch (DateTimeParseException e) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Invalid date format '" + readingDateStr + "'. Use YYYY-MM-DD");
                    continue;
                }

                if (readingDate.isAfter(LocalDate.now())) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Reading date cannot be in the future");
                    continue;
                }

                Double meterReading;
                try {
                    meterReading = Double.parseDouble(meterReadingStr);
                } catch (NumberFormatException e) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Invalid meter reading '" + meterReadingStr + "'. Must be a number");
                    continue;
                }

                if (meterReading < 0) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Meter reading cannot be negative");
                    continue;
                }

                // Find Household
                Optional<Household> householdOpt = householdRepository.findByApartmentIdAndFlatNumber(apartmentId, flatNumber);
                if (householdOpt.isEmpty()) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Household not found for flat " + flatNumber + " in this apartment");
                    continue;
                }
                Household household = householdOpt.get();

                // CSV Duplicate Check
                String csvKey = household.getId() + "_" + readingDate;
                if (processedKeysInCsv.contains(csvKey)) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Duplicate reading for flat " + flatNumber + " on date " + readingDate + " found inside the CSV itself");
                    continue;
                }

                // Database Duplicate Check
                if (waterUsageLogRepository.findByHouseholdIdAndReadingDate(household.getId(), readingDate).isPresent()) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": A reading has already been logged in database for flat " + flatNumber + " on date " + readingDate);
                    continue;
                }

                // Calculate consumption
                Optional<WaterUsageLog> lastLogOpt = waterUsageLogRepository.findFirstByHouseholdIdOrderByReadingDateDesc(household.getId());
                double previousReading = household.getInitialMeterReading();
                if (lastLogOpt.isPresent()) {
                    WaterUsageLog lastLog = lastLogOpt.get();
                    previousReading = lastLog.getMeterReading();
                    if (readingDate.isBefore(lastLog.getReadingDate())) {
                        failureCount++;
                        errors.add("Row " + rowNum + ": Date " + readingDate + " is prior to the latest logged date: " + lastLog.getReadingDate());
                        continue;
                    }
                }

                if (meterReading < previousReading) {
                    failureCount++;
                    errors.add("Row " + rowNum + ": Reading (" + meterReading + ") is less than the previous reading (" + previousReading + ")");
                    continue;
                }

                double consumption = meterReading - previousReading;

                // Save log
                WaterUsageLog log = new WaterUsageLog();
                log.setHousehold(household);
                log.setBillingCycle(billingCycle);
                log.setReadingDate(readingDate);
                log.setMeterReading(meterReading);
                log.setConsumption(consumption);
                log.setLoggedBy(user);

                waterUsageLogRepository.save(log);
                processedKeysInCsv.add(csvKey);
                successCount++;
            }
        } catch (Exception e) {
            failureCount++;
            errors.add("File reading error: " + e.getMessage());
        }

        return new CsvUploadResponse(successCount, failureCount, errors);
    }

    @Transactional(readOnly = true)
    public List<WaterUsageLog> getReadingsByHouseholdId(Long householdId) {
        return waterUsageLogRepository.findByHouseholdId(householdId);
    }
}
