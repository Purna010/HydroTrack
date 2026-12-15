package com.watermng.platform.service;

import com.watermng.platform.dto.AlertSettingRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class AlertEngineService {

    private static final Logger logger = LoggerFactory.getLogger(AlertEngineService.class);

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private AlertSettingRepository alertSettingRepository;

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private HouseholdRepository householdRepository;

    @Autowired
    private WaterUsageLogRepository waterUsageLogRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired(required = false)
    private EmailNotificationService emailNotificationService;

    @Scheduled(cron = "0 0 2 * * *")
    public void scheduledDailyLeakAudit() {
        logger.info("Executing scheduled daily water leak audit across all apartments...");
        List<Apartment> apartments = apartmentRepository.findAll();
        for (Apartment apt : apartments) {
            try {
                runLeakDetectionAudit(apt.getId(), "SYSTEM_SCHEDULED_JOB");
            } catch (Exception e) {
                logger.error("Failed to run leak audit for apartment {}: {}", apt.getName(), e.getMessage());
            }
        }
    }

    @Transactional
    public List<Alert> runLeakDetectionAudit(Long apartmentId, String initiatedBy) {
        Apartment apt = apartmentRepository.findById(apartmentId)
            .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + apartmentId));

        AlertSetting setting = alertSettingRepository.findByApartmentId(apartmentId)
            .orElseGet(() -> {
                AlertSetting defaultSetting = new AlertSetting();
                defaultSetting.setApartment(apt);
                defaultSetting.setDailyThresholdKl(1.5);
                defaultSetting.setSigmaMultiplier(2.0);
                defaultSetting.setEmailNotificationsEnabled(true);
                return alertSettingRepository.save(defaultSetting);
            });

        List<Household> households = householdRepository.findByApartmentId(apartmentId);
        List<Alert> newAlerts = new ArrayList<>();

        for (Household hh : households) {
            List<WaterUsageLog> logs = waterUsageLogRepository.findByHouseholdId(hh.getId());
            if (logs.isEmpty()) {
                continue;
            }

            WaterUsageLog latestLog = logs.get(logs.size() - 1);
            double recentConsumption = latestLog.getConsumption();
            if (recentConsumption <= 0) {
                continue;
            }

            if (logs.size() >= 3) {
                double sum = 0.0;
                for (WaterUsageLog log : logs) {
                    sum += log.getConsumption();
                }
                double mean = sum / logs.size();

                double sumSqDiff = 0.0;
                for (WaterUsageLog log : logs) {
                    sumSqDiff += Math.pow(log.getConsumption() - mean, 2);
                }
                double stdDev = Math.sqrt(sumSqDiff / (logs.size() - 1));

                double sigmaMultiplier = setting.getSigmaMultiplier() != null ? setting.getSigmaMultiplier() : 2.0;
                double outlierThreshold = mean + (sigmaMultiplier * stdDev);

                if (stdDev > 0.1 && recentConsumption > outlierThreshold) {
                    double zScore = (recentConsumption - mean) / stdDev;
                    AlertSeverity severity = zScore >= 3.0 ? AlertSeverity.CRITICAL : AlertSeverity.WARNING;

                    boolean alreadyAlerted = alertRepository.findByHouseholdIdAndStatusOrderByCreatedAtDesc(hh.getId(), AlertStatus.ACTIVE)
                        .stream().anyMatch(a -> a.getAlertType() == AlertType.LEAK_SUSPECTED_OUTLIER
                                && a.getCreatedAt().toLocalDate().isEqual(latestLog.getReadingDate()));

                    if (!alreadyAlerted) {
                        Alert alert = new Alert();
                        alert.setApartment(apt);
                        alert.setHousehold(hh);
                        alert.setAlertType(AlertType.LEAK_SUSPECTED_OUTLIER);
                        alert.setSeverity(severity);
                        alert.setTitle("Suspected Water Leak in Flat " + hh.getFlatNumber());
                        alert.setMessage(String.format(
                            "Consumption of %.2f kL is %.1fσ above the household historical baseline (mean: %.2f kL, σ: %.2f kL). Anomaly threshold: %.2f kL.",
                            recentConsumption, zScore, mean, stdDev, outlierThreshold
                        ));
                        alert.setConsumption(recentConsumption);
                        alert.setBaselineMean(Math.round(mean * 100.0) / 100.0);
                        alert.setBaselineStdDev(Math.round(stdDev * 100.0) / 100.0);
                        alert.setThresholdValue(Math.round(outlierThreshold * 100.0) / 100.0);
                        alert.setStatus(AlertStatus.ACTIVE);

                        Alert saved = alertRepository.save(alert);
                        newAlerts.add(saved);
                        dispatchNotification(saved, setting.getEmailNotificationsEnabled());
                    }
                }
            }

            double thresholdLimit = setting.getDailyThresholdKl() != null ? setting.getDailyThresholdKl() : 1.5;
            if (recentConsumption > thresholdLimit) {
                boolean alreadyAlerted = alertRepository.findByHouseholdIdAndStatusOrderByCreatedAtDesc(hh.getId(), AlertStatus.ACTIVE)
                    .stream().anyMatch(a -> a.getAlertType() == AlertType.HIGH_CONSUMPTION_THRESHOLD
                            && a.getCreatedAt().toLocalDate().isEqual(latestLog.getReadingDate()));

                if (!alreadyAlerted) {
                    Alert alert = new Alert();
                    alert.setApartment(apt);
                    alert.setHousehold(hh);
                    alert.setAlertType(AlertType.HIGH_CONSUMPTION_THRESHOLD);
                    alert.setSeverity(AlertSeverity.WARNING);
                    alert.setTitle("High Consumption Alert: Flat " + hh.getFlatNumber());
                    alert.setMessage(String.format(
                        "Daily consumption of %.2f kL has breached the configured threshold of %.2f kL for %s.",
                        recentConsumption, thresholdLimit, apt.getName()
                    ));
                    alert.setConsumption(recentConsumption);
                    alert.setThresholdValue(thresholdLimit);
                    alert.setStatus(AlertStatus.ACTIVE);

                    Alert saved = alertRepository.save(alert);
                    newAlerts.add(saved);
                    dispatchNotification(saved, setting.getEmailNotificationsEnabled());
                }
            }
        }

        if (setting.getEmailNotificationsEnabled() && emailNotificationService != null && !newAlerts.isEmpty()) {
            User admin = apt.getAdmin();
            if (admin != null && admin.getEmail() != null && !admin.getEmail().trim().isEmpty()) {
                try {
                    emailNotificationService.sendAdminAnomalyReport(apt.getName(), newAlerts, admin.getEmail(), admin.getFullName());
                } catch (Exception e) {
                    logger.warn("Could not dispatch admin anomaly report: {}", e.getMessage());
                }
            }
        }

        logger.info("Completed leak audit for apartment {}. Flagged {} new alerts.", apt.getName(), newAlerts.size());
        return newAlerts;
    }

    private void dispatchNotification(Alert alert, boolean emailEnabled) {
        logger.info("[NOTIFICATION DISPATCH] Alert ID: {} | Flat: {} | Type: {} | Severity: {}",
                alert.getId(), alert.getHousehold() != null ? alert.getHousehold().getFlatNumber() : "N/A",
                alert.getAlertType(), alert.getSeverity());
        if (emailEnabled) {
            logger.info("[EMAIL TRIGGER] Notification email queued for flat {} resident regarding: {}",
                    alert.getHousehold() != null ? alert.getHousehold().getFlatNumber() : "N/A", alert.getTitle());
            try {
                if (emailNotificationService != null && alert.getHousehold() != null) {
                    userRepository.findByHouseholdId(alert.getHousehold().getId()).ifPresent(resUser -> {
                        if (resUser.getEmail() != null && !resUser.getEmail().trim().isEmpty()) {
                            if (alert.getAlertType() == AlertType.HIGH_CONSUMPTION_THRESHOLD) {
                                double threshold = alert.getThresholdValue() != null ? alert.getThresholdValue() : 1.5;
                                double excess = Math.max(0, (alert.getConsumption() != null ? alert.getConsumption() : 0.0) - threshold);
                                emailNotificationService.sendOveruseAlertWithReductionTips(alert, resUser.getEmail(), resUser.getFullName(), threshold, excess);
                            } else {
                                emailNotificationService.sendAlertNotification(alert, resUser.getEmail(), resUser.getFullName());
                            }
                        }
                    });
                }
            } catch (Exception e) {
                logger.warn("Could not dispatch alert email: {}", e.getMessage());
            }
        }
    }

    @Transactional
    public Alert acknowledgeAlert(Long alertId, String username) {
        Alert alert = alertRepository.findById(alertId)
            .orElseThrow(() -> new IllegalArgumentException("Alert not found with ID: " + alertId));
        alert.setStatus(AlertStatus.ACKNOWLEDGED);
        return alertRepository.save(alert);
    }

    @Transactional
    public Alert resolveAlert(Long alertId, String username) {
        Alert alert = alertRepository.findById(alertId)
            .orElseThrow(() -> new IllegalArgumentException("Alert not found with ID: " + alertId));
        alert.setStatus(AlertStatus.RESOLVED);
        alert.setResolvedAt(LocalDateTime.now());
        userRepository.findByUsername(username).ifPresent(alert::setResolvedBy);
        return alertRepository.save(alert);
    }

    @Transactional(readOnly = true)
    public List<Alert> getAlertsByApartment(Long apartmentId) {
        return alertRepository.findByApartmentIdOrderByCreatedAtDesc(apartmentId);
    }

    @Transactional(readOnly = true)
    public List<Alert> getAlertsByHousehold(Long householdId) {
        return alertRepository.findByHouseholdIdOrderByCreatedAtDesc(householdId);
    }

    @Transactional(readOnly = true)
    public AlertSetting getAlertSettings(Long apartmentId) {
        Apartment apt = apartmentRepository.findById(apartmentId)
            .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + apartmentId));
        return alertSettingRepository.findByApartmentId(apartmentId)
            .orElseGet(() -> {
                AlertSetting defaultSetting = new AlertSetting();
                defaultSetting.setApartment(apt);
                defaultSetting.setDailyThresholdKl(1.5);
                defaultSetting.setSigmaMultiplier(2.0);
                defaultSetting.setEmailNotificationsEnabled(true);
                return alertSettingRepository.save(defaultSetting);
            });
    }

    @Transactional
    public AlertSetting updateAlertSettings(Long apartmentId, AlertSettingRequest request) {
        Apartment apt = apartmentRepository.findById(apartmentId)
            .orElseThrow(() -> new IllegalArgumentException("Apartment not found with ID: " + apartmentId));

        AlertSetting setting = alertSettingRepository.findByApartmentId(apartmentId)
            .orElseGet(() -> {
                AlertSetting s = new AlertSetting();
                s.setApartment(apt);
                return s;
            });

        setting.setDailyThresholdKl(request.getDailyThresholdKl());
        setting.setSigmaMultiplier(request.getSigmaMultiplier());
        if (request.getEmailNotificationsEnabled() != null) {
            setting.setEmailNotificationsEnabled(request.getEmailNotificationsEnabled());
        }
        return alertSettingRepository.save(setting);
    }
}
