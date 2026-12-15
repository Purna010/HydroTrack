package com.watermng.platform.service;

import com.watermng.platform.model.Alert;
import com.watermng.platform.model.Bill;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;

@Service
public class EmailNotificationService {

    private static final Logger logger = LoggerFactory.getLogger(EmailNotificationService.class);
    private static final int MAX_AUDIT_LOGS = 50;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${app.mail.from-email:${spring.mail.username:noreply@hydrotrack.local}}")
    private String fromEmail;

    @Value("${app.mail.sender-name:HydroTrack Water Platform}")
    private String senderName;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    private final ConcurrentLinkedDeque<EmailDispatchRecord> emailAuditLogs = new ConcurrentLinkedDeque<>();

    private static final Set<String> DUMMY_SEED_EMAILS = Set.of(
        "admin@hydrotrack.com",
        "resident@hydrotrack.com",
        "priya.venkat@outlook.com",
        "rohan.desh@yahoo.com",
        "ananya.mukh88@gmail.com",
        "kavya.nair@icloud.com",
        "v.singhania@rediffmail.com",
        "sneha.kulkarni@gmail.com",
        "aditya.verma01@gmail.com",
        "meera.patel95@gmail.com",
        "arjun.nambiar@protonmail.com",
        "divya.ranga@gmail.com",
        "manish.tiwari@outlook.com",
        "pooja.hegde87@gmail.com",
        "rahul.chawla@gmail.com",
        "siddharth.b@zoho.com",
        "ishita.gupta11@gmail.com",
        "gaurav.joshi@yahoo.com",
        "deepika.sundar@gmail.com",
        "tanmay.roy93@gmail.com",
        "niharika.reddy@gmail.com",
        "karan.malhotra@gmail.com",
        "swati.sengupta@gmail.com",
        "alok.agarwal@hotmail.com",
        "bhavna.chauhan@gmail.com",
        "chirag.shetty@gmail.com",
        "varun.bhatia@outlook.com",
        "sunita.rao76@gmail.com",
        "kunal.mehta90@gmail.com",
        "harish.pillai@gmail.com",
        "ritu.rathore@yahoo.com"
    );

    public boolean isDummySeedEmail(String email) {
        if (email == null) {
            return true;
        }
        String clean = email.trim().toLowerCase();
        return DUMMY_SEED_EMAILS.contains(clean);
    }

    public static class EmailDispatchRecord {
        private String id;
        private String timestamp;
        private String recipient;
        private String subject;
        private String type;
        private String status;
        private String summary;
        private String errorDetail;

        public EmailDispatchRecord() {}

        public EmailDispatchRecord(String id, String timestamp, String recipient, String subject,
                                   String type, String status, String summary, String errorDetail) {
            this.id = id;
            this.timestamp = timestamp;
            this.recipient = recipient;
            this.subject = subject;
            this.type = type;
            this.status = status;
            this.summary = summary;
            this.errorDetail = errorDetail;
        }

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getTimestamp() { return timestamp; }
        public void setTimestamp(String timestamp) { this.timestamp = timestamp; }
        public String getRecipient() { return recipient; }
        public void setRecipient(String recipient) { this.recipient = recipient; }
        public String getSubject() { return subject; }
        public void setSubject(String subject) { this.subject = subject; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getSummary() { return summary; }
        public void setSummary(String summary) { this.summary = summary; }
        public String getErrorDetail() { return errorDetail; }
        public void setErrorDetail(String errorDetail) { this.errorDetail = errorDetail; }
    }

    public EmailDispatchRecord sendBillNotification(Bill bill, String toEmail, String residentName) {
        String flatNo = bill.getHousehold() != null ? bill.getHousehold().getFlatNumber() : "Flat";
        String invoiceNo = bill.getInvoiceNumber() != null ? bill.getInvoiceNumber() : ("INV-" + bill.getId());
        String subject = String.format("💧 Water Bill Generated: Flat %s - Invoice %s", flatNo, invoiceNo);

        String htmlContent = buildBillHtmlTemplate(bill, residentName, flatNo, invoiceNo);
        String summary = String.format("Invoice: %s | Flat: %s | Amount: ₹%.2f | Due: %s",
                invoiceNo, flatNo, bill.getTotalAmount(), bill.getDueDate());

        return dispatchEmail(toEmail, subject, htmlContent, "BILL_GENERATED", summary);
    }

    public EmailDispatchRecord sendAlertNotification(Alert alert, String toEmail, String residentName) {
        String flatNo = alert.getHousehold() != null ? alert.getHousehold().getFlatNumber() : "Community";
        String severity = alert.getSeverity() != null ? alert.getSeverity().name() : "WARNING";
        String subject = String.format("🚨 URGENT WATER ALERT: Flat %s - %s", flatNo, alert.getTitle());

        String htmlContent = buildAlertHtmlTemplate(alert, residentName, flatNo, severity);
        String summary = String.format("Severity: %s | Flat: %s | Alert: %s | Logged: %.2f kL",
                severity, flatNo, alert.getTitle(), alert.getConsumption() != null ? alert.getConsumption() : 0.0);

        return dispatchEmail(toEmail, subject, htmlContent, "WATER_LEAK_ALERT", summary);
    }

    public EmailDispatchRecord sendOveruseAlertWithReductionTips(Alert alert, String toEmail, String residentName, double thresholdKl, double excessKl) {
        String flatNo = alert.getHousehold() != null ? alert.getHousehold().getFlatNumber() : "Flat";
        String subject = String.format("⚠️ High Water Overuse Warning: Flat %s - Action Recommended", flatNo);

        String htmlContent = buildOveruseAlertHtmlTemplate(alert, residentName, flatNo, thresholdKl, excessKl);
        String summary = String.format("Overuse: Flat %s | Logged: %.2f kL | Threshold: %.2f kL | Excess: %.2f kL",
                flatNo, alert.getConsumption() != null ? alert.getConsumption() : 0.0, thresholdKl, excessKl);

        return dispatchEmail(toEmail, subject, htmlContent, "OVERUSE_ALERT", summary);
    }

    public EmailDispatchRecord sendAdminAnomalyReport(String apartmentName, List<Alert> activeAlerts, String adminEmail, String adminName) {
        String subject = String.format("📊 Anomaly & Leak Detection Executive Report: %s (%d Alerts)", apartmentName, activeAlerts != null ? activeAlerts.size() : 0);

        String htmlContent = buildAdminAnomalyReportHtmlTemplate(apartmentName, activeAlerts, adminName);
        String summary = String.format("Admin Anomaly Report for %s | Total Anomalies: %d",
                apartmentName, activeAlerts != null ? activeAlerts.size() : 0);

        return dispatchEmail(adminEmail, subject, htmlContent, "ADMIN_ANOMALY_REPORT", summary);
    }

    public EmailDispatchRecord sendPaymentReceiptNotification(Bill bill, String toEmail, String residentName) {
        String flatNo = bill.getHousehold() != null ? bill.getHousehold().getFlatNumber() : "Flat";
        String invoiceNo = bill.getInvoiceNumber() != null ? bill.getInvoiceNumber() : ("INV-" + bill.getId());
        String subject = String.format("✅ Payment Receipt Confirmed: Flat %s - Invoice %s", flatNo, invoiceNo);

        String htmlContent = buildPaymentReceiptHtmlTemplate(bill, residentName, flatNo, invoiceNo);
        String summary = String.format("Receipt for %s | Flat: %s | Amount Paid: ₹%.2f | Method: %s",
                invoiceNo, flatNo, bill.getTotalAmount(), bill.getPaymentMethod() != null ? bill.getPaymentMethod() : "Razorpay");

        return dispatchEmail(toEmail, subject, htmlContent, "PAYMENT_CONFIRMATION", summary);
    }

    public EmailDispatchRecord sendTestEmail(String toEmail, String recipientName, String sampleType) {
        String timeNow = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss"));
        String name = recipientName != null && !recipientName.trim().isEmpty() ? recipientName : "Resident";
        String type = sampleType != null ? sampleType.toUpperCase() : "TEST_EMAIL";

        String subject;
        String htmlContent;

        if ("BILL_GENERATED".equals(type)) {
            subject = "💧 HydroTrack Utility Bill Generated - Invoice #INV-SAMPLE";
            htmlContent = String.format("""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                    <div style="background: linear-gradient(135deg, #1e40af, #3b82f6); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                        <h1 style="margin: 0; font-size: 22px;">💧 HydroTrack Water Platform</h1>
                        <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Monthly Utility Invoice • Flat SP-101</p>
                    </div>
                    <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                        <p>Dear <strong>%s</strong>,</p>
                        <p>Your water consumption invoice for the current billing cycle is ready. Please find the charge breakdown below:</p>
                        <table style="width: 100%%; border-collapse: collapse; margin: 15px 0; font-size: 13px;">
                            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 10px; text-align: left;">Description</th>
                                <th style="padding: 10px; text-align: right;">Amount (₹)</th>
                            </tr>
                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                <td style="padding: 10px;">Individual Consumption (14.20 kL)</td>
                                <td style="padding: 10px; text-align: right; font-weight: bold;">₹426.00</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                <td style="padding: 10px;">Shared Community Area Allocation</td>
                                <td style="padding: 10px; text-align: right; font-weight: bold;">₹95.00</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                <td style="padding: 10px;">Fixed Infrastructure & Meter Charge</td>
                                <td style="padding: 10px; text-align: right; font-weight: bold;">₹50.00</td>
                            </tr>
                            <tr style="background: #eff6ff; font-weight: bold; color: #1e40af;">
                                <td style="padding: 12px 10px;">Total Due Payable</td>
                                <td style="padding: 12px 10px; text-align: right; font-size: 16px;">₹571.00</td>
                            </tr>
                        </table>
                        <p style="font-size: 12px; color: #64748b;">Due Date: 15th of next month. Log in to your portal to make instant online payments or download your official PDF invoice.</p>
                    </div>
                    <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                        HydroTrack Autonomous Water Billing • Automated Dispatch
                    </div>
                </div>
                """, name);
        } else if ("WATER_LEAK_ALERT".equals(type)) {
            subject = "⚠️ URGENT: Suspected Continuous Water Leak Detected - Flat SP-101";
            htmlContent = String.format("""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #fee2e2; border-radius: 16px; background: #ffffff;">
                    <div style="background: linear-gradient(135deg, #dc2626, #ef4444); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                        <h1 style="margin: 0; font-size: 22px;">⚠️ HydroTrack Leak Detection Engine</h1>
                        <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Immediate Inspection Recommended</p>
                    </div>
                    <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                        <p>Hello <strong>%s</strong>,</p>
                        <p>Our real-time flow telemetry engine has detected an abnormal continuous consumption pattern in your household that deviates significantly from your apartment's baseline.</p>
                        <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 8px; margin: 15px 0; font-size: 13px;">
                            <strong>Inspection Guidance:</strong><br/>
                            • Check for running toilet flush tanks or worn flapper valves.<br/>
                            • Inspect kitchen and bathroom faucet aerators for continuous dripping.<br/>
                            • Verify RO water purifier drain pipes are not expelling water non-stop.<br/>
                            • Contact building maintenance if hidden pipe seepage is observed.
                        </div>
                    </div>
                    <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                        HydroTrack Autonomous Alert Engine • SP Apartments
                    </div>
                </div>
                """, name);
        } else if ("OVERUSE_ALERT".equals(type)) {
            subject = "📈 Notice: High Water Consumption Alert & Water Conservation Tips";
            htmlContent = String.format("""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #fef3c7; border-radius: 16px; background: #ffffff;">
                    <div style="background: linear-gradient(135deg, #d97706, #f59e0b); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                        <h1 style="margin: 0; font-size: 22px;">📊 HydroTrack Smart Water Conservation</h1>
                        <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Usage Alert & Reduction Recommendations</p>
                    </div>
                    <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                        <p>Hello <strong>%s</strong>,</p>
                        <p>Your current water usage is approaching or has exceeded the daily tier threshold of <strong>1.50 kL</strong>.</p>
                        <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 8px; margin: 15px 0; font-size: 13px;">
                            <strong>Actionable Reduction Tips:</strong><br/>
                            • Install low-flow aerators on taps to save up to 40%% water.<br/>
                            • Run washing machines only with full loads to reduce per-cycle waste.<br/>
                            • Shorten shower duration by 2 minutes to conserve over 40 liters daily.<br/>
                            • Turn off running taps while brushing or soaping hands.
                        </div>
                    </div>
                    <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                        HydroTrack Conservation System • Automated Dispatch
                    </div>
                </div>
                """, name);
        } else if ("ADMIN_ANOMALY_REPORT".equals(type)) {
            subject = "📑 HydroTrack Executive Anomaly & Telemetry Report - SP Apartments";
            htmlContent = String.format("""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                    <div style="background: linear-gradient(135deg, #0f172a, #334155); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                        <h1 style="margin: 0; font-size: 22px;">🏢 Apartment Admin Anomaly Report</h1>
                        <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Telemetry Summary • %s</p>
                    </div>
                    <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                        <p>Dear Administrator <strong>%s</strong>,</p>
                        <p>Here is the automated summary of system anomalies and leak audits recorded for your apartment community.</p>
                        <div style="background: #f8fafc; border-left: 4px solid #3b82f6; padding: 12px 16px; border-radius: 8px; margin: 15px 0; font-size: 13px;">
                            <strong>Telemetry Overview:</strong><br/>
                            • Community: SP Apartments<br/>
                            • Active Anomalies Flagged: 1<br/>
                            • Resolved Inquiries: 2<br/>
                            • Overall Leak Engine Status: 100%% Operational
                        </div>
                    </div>
                    <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                        HydroTrack Executive Reporting Engine • Automated Dispatch
                    </div>
                </div>
                """, timeNow, name);
        } else if ("ADMIN_VERIFICATION".equalsIgnoreCase(type)) {
            subject = "🔐 HydroTrack: Verify Your Community Administrator Account - Code 584920";
            htmlContent = String.format("""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                    <div style="background: linear-gradient(135deg, #0369a1, #0284c7); padding: 22px; border-radius: 12px; color: #ffffff; text-align: center;">
                        <div style="font-size: 28px; margin-bottom: 6px;">🔐</div>
                        <h1 style="margin: 0; font-size: 20px;">HydroTrack Water Platform</h1>
                        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Community Administrator Verification Preview</p>
                    </div>
                    <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                        <p>Dear Administrator <strong>%s</strong>,</p>
                        <p>This is a preview of the account verification code sent to newly registered Community Administrators.</p>
                        <div style="text-align: center; padding: 20px 0; background: #f8fafc; border-radius: 12px; margin: 15px 0;">
                            <span style="font-size: 12px; text-transform: uppercase; font-weight: 700; color: #64748b; letter-spacing: 1px; display: block; margin-bottom: 6px;">Sample Verification Code</span>
                            <div style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #0284c7; font-family: monospace;">584920</div>
                            <span style="font-size: 11px; color: #94a3b8; display: block; margin-top: 6px;">Valid for 24 hours.</span>
                        </div>
                    </div>
                    <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                        HydroTrack Autonomous Multi-Community Water Platform • Automated System Email
                    </div>
                </div>
                """, name);
        } else {
            subject = "🧪 HydroTrack Test Notification - Transactional Email Verified";
            htmlContent = String.format("""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                    <div style="background: linear-gradient(135deg, #2563eb, #3b82f6); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                        <h1 style="margin: 0; font-size: 22px;">💧 HydroTrack Water Platform</h1>
                        <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Transactional Notification System Test</p>
                    </div>
                    <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                        <p>Hello <strong>%s</strong>,</p>
                        <p>This is a test notification confirming that your email address is linked to the HydroTrack Smart Water Management Platform.</p>
                        <div style="background: #f8fafc; border-left: 4px solid #10b981; padding: 12px 16px; border-radius: 8px; margin: 15px 0;">
                            <strong>Dispatch Details:</strong><br/>
                            • Recipient: %s<br/>
                            • Timestamp: %s<br/>
                            • Gateway: Brevo SMTP Relay (smtp-relay.brevo.com:587)<br/>
                            • Operational Status: Active & Connected
                        </div>
                        <p>You will receive automated dispatches for monthly utility bills, water reduction tips, and anomaly detection audits.</p>
                    </div>
                    <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                        HydroTrack Autonomous Multi-Community Water Platform • Automated System Email
                    </div>
                </div>
                """, name, toEmail, timeNow);
        }

        String summary = String.format("%s to %s at %s", type, toEmail, timeNow);
        return dispatchEmail(toEmail, subject, htmlContent, type, summary);
    }

    public EmailDispatchRecord sendAdminVerificationEmail(String toEmail, String adminName, String verificationCode) {
        String name = adminName != null && !adminName.trim().isEmpty() ? adminName : "Community Administrator";
        String subject = "🔐 HydroTrack: Verify Your Community Administrator Account - Code " + verificationCode;
        String htmlContent = String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #0369a1, #0284c7); padding: 22px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <div style="font-size: 28px; margin-bottom: 6px;">🔐</div>
                    <h1 style="margin: 0; font-size: 20px;">HydroTrack Water Platform</h1>
                    <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Community Administrator Verification</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Thank you for registering as a Community Administrator on HydroTrack. Before you can register your community apartment, configure tariff plans, and onboard households and residents, your administrator account must be verified.</p>
                    <div style="text-align: center; padding: 20px 0; background: #f8fafc; border-radius: 12px; margin: 15px 0;">
                        <span style="font-size: 12px; text-transform: uppercase; font-weight: 700; color: #64748b; letter-spacing: 1px; display: block; margin-bottom: 6px;">Your 6-Digit Verification Code</span>
                        <div style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #0284c7; font-family: monospace;">%s</div>
                        <span style="font-size: 11px; color: #94a3b8; display: block; margin-top: 6px;">Valid for 24 hours. Do not share this code.</span>
                    </div>
                    <p style="font-size: 13px; color: #475569;">
                        Enter this 6-digit code on your verification page to activate full access, or contact your platform administrator for instant authorization.
                    </p>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Autonomous Multi-Community Water Platform • Automated System Email
                </div>
            </div>
            """, name, verificationCode);

        String summary = String.format("Admin Verification Code %s to %s", verificationCode, toEmail);
        return dispatchEmail(toEmail, subject, htmlContent, "ADMIN_VERIFICATION", summary);
    }

    public EmailDispatchRecord sendAdminApprovalEmail(String toEmail, String adminName, String apartmentName, String reviewComments) {
        String name = adminName != null && !adminName.trim().isEmpty() ? adminName : "Community Administrator";
        String property = apartmentName != null && !apartmentName.trim().isEmpty() ? apartmentName : "Your Community";
        String comments = reviewComments != null && !reviewComments.trim().isEmpty() ? reviewComments : "Your government ID and property documents have been verified and approved.";
        String subject = "🎉 HydroTrack: Community Administrator Account Approved - " + property;
        String htmlContent = String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #059669, #10b981); padding: 22px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <div style="font-size: 28px; margin-bottom: 6px;">🎉</div>
                    <h1 style="margin: 0; font-size: 20px;">HydroTrack Water Platform</h1>
                    <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Community Administrator Application Approved</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Great news! The system administrator has reviewed and <strong>approved</strong> your Community Administrator application for <strong>%s</strong>.</p>
                    <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 14px 18px; border-radius: 8px; margin: 16px 0;">
                        <strong style="color: #166534; font-size: 13px;">Administrator Review Comments:</strong><br/>
                        <span style="color: #15803d; font-size: 13px;">%s</span>
                    </div>
                    <p style="font-size: 13px; color: #475569;">
                        Your account is now fully active. You can log in to your dashboard to register households, configure smart meters, and onboard residents.
                    </p>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Autonomous Multi-Community Water Platform • Automated System Email
                </div>
            </div>
            """, name, property, comments);

        String summary = String.format("Admin Approval Email for %s to %s", property, toEmail);
        return dispatchEmail(toEmail, subject, htmlContent, "ADMIN_VERIFICATION_APPROVED", summary);
    }

    public EmailDispatchRecord sendAdminRejectionEmail(String toEmail, String adminName, String rejectionComments) {
        String name = adminName != null && !adminName.trim().isEmpty() ? adminName : "Community Administrator";
        String comments = rejectionComments != null && !rejectionComments.trim().isEmpty() ? rejectionComments : "Verification documents could not be validated. Please provide clear copies of your Government ID and House Bond / Certificate.";
        String subject = "⚠️ HydroTrack: Update on Your Community Administrator Application";
        String htmlContent = String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #e11d48, #f43f5e); padding: 22px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <div style="font-size: 28px; margin-bottom: 6px;">⚠️</div>
                    <h1 style="margin: 0; font-size: 20px;">HydroTrack Water Platform</h1>
                    <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Community Administrator Application Update</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>The system administrator has reviewed your Community Administrator application documents and requires updates before approval.</p>
                    <div style="background: #fff1f2; border-left: 4px solid #f43f5e; padding: 14px 18px; border-radius: 8px; margin: 16px 0;">
                        <strong style="color: #9f1239; font-size: 13px;">Reviewer Comments & Required Actions:</strong><br/>
                        <span style="color: #be123c; font-size: 13px;">%s</span>
                    </div>
                    <p style="font-size: 13px; color: #475569;">
                        Please visit your verification portal to review the administrator feedback and re-submit your updated Government ID and House Bond or Certificate.
                    </p>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Autonomous Multi-Community Water Platform • Automated System Email
                </div>
            </div>
            """, name, comments);

        String summary = String.format("Admin Rejection Notice to %s", toEmail);
        return dispatchEmail(toEmail, subject, htmlContent, "ADMIN_VERIFICATION_REJECTED", summary);
    }

    private EmailDispatchRecord dispatchEmail(String toEmail, String subject, String htmlBody, String type, String summary) {
        String recordId = "EML-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String timeStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));

        if (toEmail == null || toEmail.trim().isEmpty()) {
            toEmail = "resident@hydrotrack.com";
        }

        EmailDispatchRecord record = new EmailDispatchRecord();
        record.setId(recordId);
        record.setTimestamp(timeStr);
        record.setRecipient(toEmail);
        record.setSubject(subject);
        record.setType(type);
        record.setSummary(summary);

        if (isDummySeedEmail(toEmail)) {
            record.setStatus("SKIPPED_DUMMY_RECIPIENT");
            record.setErrorDetail("Dummy seed address bypassed to preserve Brevo SMTP quota. Real dispatches reserved for sripurna67@gmail.com and newly registered users.");
            logger.info("[EMAIL SKIPPED] Bypassed dummy seed address: {} to preserve SMTP quota", toEmail);
            emailAuditLogs.addFirst(record);
            while (emailAuditLogs.size() > MAX_AUDIT_LOGS) {
                emailAuditLogs.pollLast();
            }
            return record;
        }

        boolean hasCredentials = mailPassword != null && !mailPassword.trim().isEmpty();

        if (mailSender != null && hasCredentials) {
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
                helper.setFrom(fromEmail, senderName);
                helper.setTo(toEmail);
                helper.setSubject(subject);
                helper.setText(htmlBody, true);

                mailSender.send(message);
                record.setStatus("SENT_VIA_SMTP");
                logger.info("[EMAIL SUCCESS] Dispatched email to {} | Subject: {} | ID: {}", toEmail, subject, recordId);
            } catch (Exception e) {
                record.setStatus("FAILED_OFFLINE");
                record.setErrorDetail(e.getMessage());
                logger.warn("[EMAIL OFFLINE/ERROR] Could not send email via SMTP ({}). Recorded simulated dispatch.", e.getMessage());
            }
        } else {
            record.setStatus("SIMULATED_SUCCESS");
            record.setErrorDetail("SMTP credentials not provided in SPRING_MAIL_PASSWORD. Simulated dispatch logged.");
            logger.info("[EMAIL SIMULATED] {} to {} | Subject: {} | Summary: {}", type, toEmail, subject, summary);
        }

        emailAuditLogs.addFirst(record);
        while (emailAuditLogs.size() > MAX_AUDIT_LOGS) {
            emailAuditLogs.pollLast();
        }

        return record;
    }

    public List<EmailDispatchRecord> getRecentEmailLogs() {
        return new ArrayList<>(emailAuditLogs);
    }

    private String buildBillHtmlTemplate(Bill bill, String residentName, String flatNo, String invoiceNo) {
        String dueDate = bill.getDueDate() != null ? bill.getDueDate().toString() : "Immediate";
        double total = bill.getTotalAmount() != null ? bill.getTotalAmount() : 0.0;
        double consumption = bill.getTotalConsumptionKl() != null ? bill.getTotalConsumptionKl() : 0.0;

        return String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #1d4ed8, #2563eb); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <h1 style="margin: 0; font-size: 22px;">💧 Water Utility Bill</h1>
                    <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Flat %s • Invoice %s</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Your water utility bill for <strong>Flat %s</strong> has been calculated and generated.</p>
                    
                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 15px; margin: 15px 0;">
                        <table style="width: 100%%; border-collapse: collapse; font-size: 13px;">
                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                <td style="padding: 6px 0; color: #64748b;">Metered Consumption:</td>
                                <td style="padding: 6px 0; text-align: right; font-weight: bold; color: #2563eb;">%.2f kL (%,d Litres)</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                <td style="padding: 6px 0; color: #64748b;">Tariff Plan - Base Slab:</td>
                                <td style="padding: 6px 0; text-align: right; font-weight: 600;">₹%.2f</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                <td style="padding: 6px 0; color: #64748b;">Tariff Plan - Excess Slab:</td>
                                <td style="padding: 6px 0; text-align: right; font-weight: 600;">₹%.2f</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                <td style="padding: 6px 0; color: #64748b;">Fixed Maintenance Fee:</td>
                                <td style="padding: 6px 0; text-align: right; font-weight: 600;">₹%.2f</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                <td style="padding: 6px 0; color: #64748b;">Shared Tanker Allocation:</td>
                                <td style="padding: 6px 0; text-align: right; font-weight: 600;">₹%.2f</td>
                            </tr>
                            <tr style="font-size: 15px; font-weight: bold; color: #0f172a;">
                                <td style="padding: 10px 0 4px;">Total Amount Due:</td>
                                <td style="padding: 10px 0 4px; text-align: right; color: #1d4ed8;">₹%.2f</td>
                            </tr>
                            <tr>
                                <td style="padding: 2px 0; color: #dc2626; font-size: 12px;">Payment Due Date:</td>
                                <td style="padding: 2px 0; text-align: right; color: #dc2626; font-weight: bold; font-size: 12px;">%s</td>
                            </tr>
                        </table>
                    </div>

                    <div style="text-align: center; margin: 25px 0;">
                        <a href="http://localhost:5173/bills" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 13px; display: inline-block;">
                            💳 Pay with Razorpay Online
                        </a>
                    </div>
                    <p style="font-size: 12px; color: #64748b;">You can settle via UPI (Google Pay, PhonePe, Paytm), Debit/Credit Cards, or NetBanking directly through your resident portal.</p>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Autonomous Water Management System • Generated for Flat %s
                </div>
            </div>
            """, flatNo, invoiceNo, residentName != null ? residentName : "Resident",
                flatNo, consumption, Math.round(consumption * 1000),
                bill.getBaseCharges() != null ? bill.getBaseCharges() : (bill.getWaterCharges() != null ? bill.getWaterCharges() : 0.0),
                bill.getExcessCharges() != null ? bill.getExcessCharges() : 0.0,
                bill.getFixedCharges() != null ? bill.getFixedCharges() : 50.0,
                bill.getSharedAreaAllocation() != null ? bill.getSharedAreaAllocation() : 0.0,
                total, dueDate, flatNo);
    }

    private String buildAlertHtmlTemplate(Alert alert, String residentName, String flatNo, String severity) {
        String alertTitle = alert.getTitle() != null ? alert.getTitle() : "Water Flow Anomaly";
        String message = alert.getMessage() != null ? alert.getMessage() : "Abnormal continuous water discharge detected.";
        double cons = alert.getConsumption() != null ? alert.getConsumption() : 0.0;
        double mean = alert.getBaselineMean() != null ? alert.getBaselineMean() : 0.0;

        return String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #fee2e2; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #dc2626, #ef4444); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <h1 style="margin: 0; font-size: 22px;">🚨 %s Alert</h1>
                    <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Flat %s • Smart Meter Anomaly</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Our smart metering monitoring engine has flagged an active leak or consumption anomaly in <strong>Flat %s</strong>.</p>
                    
                    <div style="background: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 15px; margin: 15px 0;">
                        <h3 style="margin: 0 0 8px; color: #991b1b; font-size: 14px;">%s</h3>
                        <p style="margin: 0 0 10px; font-size: 12px; color: #7f1d1d;">%s</p>
                        <div style="font-size: 12px; color: #991b1b;">
                            • Logged Consumption: <strong>%.2f kL</strong><br/>
                            • Standard Baseline: <strong>%.2f kL</strong>
                        </div>
                    </div>

                    <p style="font-weight: bold; margin-bottom: 5px;">Recommended Immediate Actions:</p>
                    <ul style="font-size: 12px; color: #475569; padding-left: 20px; margin-top: 0;">
                        <li>Check bathroom flush tanks for invisible water overflow.</li>
                        <li>Inspect kitchen tap connections and washing machine supply lines.</li>
                        <li>Examine RO purifier waste-water pipes for continuous dripping.</li>
                        <li>Report severe leakage immediately to the Estate Management office via the resident portal.</li>
                    </ul>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Automated Leak Detection Engine • Flat %s
                </div>
            </div>
            """, severity, flatNo, residentName != null ? residentName : "Resident",
                flatNo, alertTitle, message, cons, mean, flatNo);
    }

    private String buildOveruseAlertHtmlTemplate(Alert alert, String residentName, String flatNo, double thresholdKl, double excessKl) {
        double currentUsage = alert.getConsumption() != null ? alert.getConsumption() : (thresholdKl + excessKl);

        return String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #fef3c7; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #d97706, #f59e0b); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <h1 style="margin: 0; font-size: 22px;">⚠️ High Water Overuse Alert</h1>
                    <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Flat %s • Conservation Alert</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Your water consumption for <strong>Flat %s</strong> has exceeded the community standard baseline threshold.</p>
                    
                    <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 15px; margin: 15px 0;">
                        <table style="width: 100%%; border-collapse: collapse; font-size: 13px;">
                            <tr>
                                <td style="padding: 4px 0; color: #92400e;">Logged Daily Consumption:</td>
                                <td style="padding: 4px 0; text-align: right; font-weight: bold; color: #b45309;">%.2f kL (%,d Litres)</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0; color: #92400e;">Standard Daily Threshold:</td>
                                <td style="padding: 4px 0; text-align: right; font-weight: 600;">%.2f kL</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0; color: #b91c1c; font-weight: bold;">Excess Over Threshold:</td>
                                <td style="padding: 4px 0; text-align: right; font-weight: bold; color: #b91c1c;">+%.2f kL</td>
                            </tr>
                        </table>
                    </div>

                    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 15px; margin: 15px 0;">
                        <h4 style="margin: 0 0 8px; color: #166534; font-size: 13px;">💡 Immediate Water Reduction Tips:</h4>
                        <ul style="font-size: 12px; color: #15803d; padding-left: 18px; margin: 0; line-height: 1.8;">
                            <li><strong>Install Tap Aerators:</strong> Cuts faucet flow by 40%% without losing pressure.</li>
                            <li><strong>Check Toilet Flappers:</strong> Invisible cistern leaks waste up to 200 Litres daily.</li>
                            <li><strong>Full Laundry Loads:</strong> Run washing machines only at full capacity to conserve 60L per cycle.</li>
                            <li><strong>Shorten Showers:</strong> Reducing shower time by 2 minutes saves ~30 Litres per person.</li>
                        </ul>
                    </div>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Automated Water Intelligence • Flat %s
                </div>
            </div>
            """, flatNo, residentName != null ? residentName : "Resident",
                flatNo, currentUsage, Math.round(currentUsage * 1000),
                thresholdKl, excessKl > 0 ? excessKl : (currentUsage - thresholdKl), flatNo);
    }

    private String buildAdminAnomalyReportHtmlTemplate(String apartmentName, List<Alert> activeAlerts, String adminName) {
        StringBuilder alertsHtml = new StringBuilder();
        int count = activeAlerts != null ? activeAlerts.size() : 0;

        if (activeAlerts != null && !activeAlerts.isEmpty()) {
            for (Alert a : activeAlerts) {
                String flat = a.getHousehold() != null ? a.getHousehold().getFlatNumber() : "General";
                String sevColor = a.getSeverity() != null && a.getSeverity().name().equals("CRITICAL") ? "#dc2626" : "#f59e0b";
                alertsHtml.append(String.format("""
                    <tr style="border-bottom: 1px solid #f1f5f9;">
                        <td style="padding: 8px 6px; font-weight: bold;">Flat %s</td>
                        <td style="padding: 8px 6px;"><span style="background: %s; color: white; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold;">%s</span></td>
                        <td style="padding: 8px 6px; font-size: 12px;">%s</td>
                        <td style="padding: 8px 6px; text-align: right; font-weight: bold; color: #2563eb;">%.2f kL</td>
                    </tr>
                """, flat, sevColor, a.getSeverity() != null ? a.getSeverity().name() : "WARNING",
                     a.getTitle() != null ? a.getTitle() : "Anomaly",
                     a.getConsumption() != null ? a.getConsumption() : 0.0));
            }
        } else {
            alertsHtml.append("""
                <tr>
                    <td colspan="4" style="padding: 15px; text-align: center; color: #16a34a; font-weight: bold;">
                        ✅ All meters operational. 0 continuous flow anomalies detected.
                    </td>
                </tr>
            """);
        }

        String timeNow = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm"));

        return String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #0f172a, #1e293b); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <h1 style="margin: 0; font-size: 22px;">📊 Anomaly & Leak Detection Report</h1>
                    <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">%s • Facility Management Audit</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear Administrator <strong>%s</strong>,</p>
                    <p>Here is the automated smart telemetry audit summary for <strong>%s</strong> conducted on <strong>%s</strong>.</p>
                    
                    <div style="display: flex; gap: 10px; margin: 15px 0;">
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 15px; flex: 1;">
                            <div style="font-size: 11px; color: #64748b;">Active Anomalies:</div>
                            <div style="font-size: 20px; font-weight: bold; color: %s;">%d Units</div>
                        </div>
                    </div>

                    <table style="width: 100%%; border-collapse: collapse; font-size: 12px; margin-top: 10px;">
                        <thead>
                            <tr style="background: #f8fafc; text-align: left; color: #64748b;">
                                <th style="padding: 6px;">Unit</th>
                                <th style="padding: 6px;">Severity</th>
                                <th style="padding: 6px;">Alert Type</th>
                                <th style="padding: 6px; text-align: right;">Volume</th>
                            </tr>
                        </thead>
                        <tbody>
                            %s
                        </tbody>
                    </table>

                    <div style="text-align: center; margin: 25px 0;">
                        <a href="http://localhost:5173/leakage" style="background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 13px; display: inline-block;">
                            🛠️ Open Society Leakage Panel
                        </a>
                    </div>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Autonomous Community Infrastructure • Management Bulletin
                </div>
            </div>
            """, apartmentName, adminName != null ? adminName : "Admin",
                apartmentName, timeNow, count > 0 ? "#dc2626" : "#16a34a", count, alertsHtml.toString());
    }

    private String buildPaymentReceiptHtmlTemplate(Bill bill, String residentName, String flatNo, String invoiceNo) {
        double total = bill.getTotalAmount() != null ? bill.getTotalAmount() : 0.0;
        String method = bill.getPaymentMethod() != null ? bill.getPaymentMethod() : "Razorpay Online";

        return String.format("""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcfce7; border-radius: 16px; background: #ffffff;">
                <div style="background: linear-gradient(135deg, #16a34a, #22c55e); padding: 20px; border-radius: 12px; color: #ffffff; text-align: center;">
                    <h1 style="margin: 0; font-size: 22px;">✅ Payment Receipt Confirmed</h1>
                    <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">Flat %s • Invoice %s</p>
                </div>
                <div style="padding: 20px 5px; color: #334155; line-height: 1.6;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Thank you! Your payment of <strong>₹%.2f</strong> for <strong>Flat %s</strong> has been successfully received.</p>
                    
                    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 15px; margin: 15px 0; font-size: 13px;">
                        <table style="width: 100%%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 4px 0; color: #64748b;">Invoice Reference:</td>
                                <td style="padding: 4px 0; text-align: right; font-weight: bold;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0; color: #64748b;">Amount Settled:</td>
                                <td style="padding: 4px 0; text-align: right; font-weight: bold; color: #16a34a;">₹%.2f</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0; color: #64748b;">Payment Channel:</td>
                                <td style="padding: 4px 0; text-align: right; font-weight: 600;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0; color: #64748b;">Status:</td>
                                <td style="padding: 4px 0; text-align: right; font-weight: bold; color: #16a34a;">PAID & VERIFIED</td>
                            </tr>
                        </table>
                    </div>
                    <p style="font-size: 12px; color: #64748b;">You can download your official payment invoice anytime under the 'My Bills' page.</p>
                </div>
                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                    HydroTrack Automated Billing Platform • Flat %s
                </div>
            </div>
            """, flatNo, invoiceNo, residentName != null ? residentName : "Resident",
                total, flatNo, invoiceNo, total, method, flatNo);
    }
}
