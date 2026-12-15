package com.watermng.platform.service;

import com.watermng.platform.model.Bill;
import com.watermng.platform.model.Household;
import com.watermng.platform.model.PaymentStatus;
import com.watermng.platform.model.User;
import com.watermng.platform.repository.UserRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.format.DateTimeFormatter;
import java.util.Optional;

@Service
public class PdfInvoiceService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd-MMM-yyyy");

    @Autowired(required = false)
    private UserRepository userRepository;

    public byte[] generateInvoicePdf(Bill bill) throws IOException {
        if (bill == null) {
            throw new IllegalArgumentException("Bill cannot be null");
        }

        try (PDDocument doc = new PDDocument()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            float pageWidth = PDRectangle.A4.getWidth();
            float pageHeight = PDRectangle.A4.getHeight();
            float margin = 40f;
            float contentWidth = pageWidth - (2 * margin);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                float y = pageHeight - 35f;

                drawRect(cs, 0, y - 45f, pageWidth, 80f, new Color(30, 58, 138), null);
                drawText(cs, PDType1Font.HELVETICA_BOLD, 18f, margin, y, "SMART WATER MANAGEMENT PLATFORM", Color.WHITE);
                
                String aptName = "Apartment Community";
                String aptAddress = "Residential Utility Management System";
                Household hh = bill.getHousehold();
                if (hh != null && hh.getApartment() != null) {
                    if (hh.getApartment().getName() != null) {
                        aptName = hh.getApartment().getName();
                    }
                    if (hh.getApartment().getAddress() != null) {
                        aptAddress = hh.getApartment().getAddress();
                    }
                }
                drawText(cs, PDType1Font.HELVETICA, 10f, margin, y - 18f, aptName + " | " + aptAddress, new Color(191, 219, 254));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 14f, pageWidth - margin - 140f, y - 6f, "WATER INVOICE", Color.WHITE);

                y -= 65f;

                boolean isPaid = bill.getStatus() == PaymentStatus.PAID;
                Color badgeBg = isPaid ? new Color(220, 252, 231) : new Color(254, 243, 199);
                Color badgeText = isPaid ? new Color(22, 101, 52) : new Color(180, 83, 9);
                Color badgeBorder = isPaid ? new Color(134, 239, 172) : new Color(252, 211, 77);
                String statusLabel = isPaid ? "PAID" : "PAYMENT DUE";

                float boxW = contentWidth / 2f - 6f;
                float boxH = 75f;

                drawRect(cs, margin, y - boxH, boxW, boxH, new Color(248, 250, 252), new Color(226, 232, 240));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 9f, margin + 12f, y - 16f, "INVOICE DETAILS", new Color(71, 85, 105));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 32f, "Invoice No:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 8f, margin + 75f, y - 32f, safe(bill.getInvoiceNumber()), Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 46f, "Bill Date:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 8f, margin + 75f, y - 46f, bill.getBillDate() != null ? bill.getBillDate().format(DATE_FMT) : "N/A", Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 60f, "Due Date:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 8f, margin + 75f, y - 60f, bill.getDueDate() != null ? bill.getDueDate().format(DATE_FMT) : "N/A", Color.BLACK);

                float rightBoxX = margin + boxW + 12f;
                drawRect(cs, rightBoxX, y - boxH, boxW, boxH, new Color(248, 250, 252), new Color(226, 232, 240));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 9f, rightBoxX + 12f, y - 16f, "PAYMENT STATUS", new Color(71, 85, 105));

                drawRect(cs, rightBoxX + 12f, y - 42f, 110f, 20f, badgeBg, badgeBorder);
                drawText(cs, PDType1Font.HELVETICA_BOLD, 9f, rightBoxX + 22f, y - 30f, statusLabel, badgeText);

                if (isPaid && bill.getPaidAt() != null) {
                    drawText(cs, PDType1Font.HELVETICA, 7.5f, rightBoxX + 12f, y - 56f, "Paid: " + bill.getPaidAt().format(DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm")), new Color(71, 85, 105));
                    if (bill.getPaymentMethod() != null) {
                        drawText(cs, PDType1Font.HELVETICA, 7.5f, rightBoxX + 12f, y - 68f, "Via: " + bill.getPaymentMethod(), new Color(71, 85, 105));
                    }
                } else {
                    drawText(cs, PDType1Font.HELVETICA, 7.5f, rightBoxX + 12f, y - 58f, "Scheme: Tariff Plan", new Color(71, 85, 105));
                }

                y -= (boxH + 15f);

                float hhBoxH = 68f;
                drawRect(cs, margin, y - hhBoxH, contentWidth, hhBoxH, new Color(255, 255, 255), new Color(226, 232, 240));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 9f, margin + 12f, y - 14f, "BILL TO / RESIDENT INFORMATION", new Color(30, 58, 138));

                String flatNo = hh != null ? safe(hh.getFlatNumber(), "N/A") : "N/A";
                String residentName = null;
                if (bill.getResidentName() != null && !bill.getResidentName().trim().isEmpty()) {
                    residentName = bill.getResidentName().trim();
                } else if (hh != null && hh.getResidentName() != null && !hh.getResidentName().trim().isEmpty()) {
                    residentName = hh.getResidentName().trim();
                }
                String residentEmail = hh != null ? hh.getResidentEmail() : null;

                if ((residentName == null || residentName.isEmpty() || residentEmail == null || residentEmail.isEmpty()) && hh != null && userRepository != null) {
                    try {
                        Optional<User> uOpt = userRepository.findByHouseholdId(hh.getId());
                        if (uOpt.isPresent()) {
                            User u = uOpt.get();
                            if (residentName == null || residentName.isEmpty()) {
                                residentName = (u.getFullName() != null && !u.getFullName().trim().isEmpty()) ? u.getFullName().trim() : u.getUsername();
                            }
                            if (residentEmail == null || residentEmail.isEmpty()) {
                                residentEmail = u.getEmail();
                            }
                        }
                    } catch (Exception ignored) {}
                }

                if (residentName == null || residentName.isEmpty()) {
                    residentName = "Resident (" + flatNo + ")";
                }
                if (residentEmail == null || residentEmail.isEmpty()) {
                    residentEmail = "N/A";
                }

                String areaSqft = hh != null && hh.getFlatSizeSqft() != null ? String.format("%.0f sqft", hh.getFlatSizeSqft()) : "N/A";
                String meterNo = hh != null ? safe(hh.getMeterNumber(), "Unmetered") : "Unmetered";
                String meterStatus = hh != null && hh.getMeterStatus() != null ? hh.getMeterStatus().name() : "N/A";

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 30f, "Resident Name:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 9.5f, margin + 85f, y - 30f, residentName, new Color(15, 23, 42));

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 45f, "Email Address:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 8f, margin + 85f, y - 45f, residentEmail, Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 58f, "Flat / Unit:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 8.5f, margin + 85f, y - 58f, "Flat " + flatNo, new Color(30, 58, 138));

                float col2X = margin + 270f;
                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, col2X, y - 30f, "Meter Number:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 8.5f, col2X + 75f, y - 30f, meterNo + " (" + meterStatus + ")", Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, col2X, y - 45f, "Flat Area:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 8.5f, col2X + 75f, y - 45f, areaSqft, Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, col2X, y - 58f, "Tariff Scheme:", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 8f, col2X + 75f, y - 58f, "Tariff Plans (Tiered Base/Excess)", Color.BLACK);

                y -= (hhBoxH + 15f);

                float meterBoxH = 45f;
                drawRect(cs, margin, y - meterBoxH, contentWidth, meterBoxH, new Color(241, 245, 249), new Color(203, 213, 225));
                float colW = contentWidth / 4f;

                drawText(cs, PDType1Font.HELVETICA_BOLD, 7.5f, margin + 10f, y - 14f, "PREVIOUS READING", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 10f, margin + 10f, y - 30f, String.format("%.2f kL", bill.getPreviousReading() != null ? bill.getPreviousReading() : 0.0), Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 7.5f, margin + colW + 10f, y - 14f, "CURRENT READING", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 10f, margin + colW + 10f, y - 30f, String.format("%.2f kL", bill.getCurrentReading() != null ? bill.getCurrentReading() : 0.0), Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 7.5f, margin + (2 * colW) + 10f, y - 14f, "NET CONSUMPTION", new Color(30, 58, 138));
                double totalKl = bill.getTotalConsumptionKl() != null ? bill.getTotalConsumptionKl() : 0.0;
                drawText(cs, PDType1Font.HELVETICA_BOLD, 11f, margin + (2 * colW) + 10f, y - 30f, String.format("%.2f kL", totalKl), new Color(30, 58, 138));

                drawText(cs, PDType1Font.HELVETICA_BOLD, 7.5f, margin + (3 * colW) + 10f, y - 14f, "IN LITRES", new Color(100, 116, 139));
                drawText(cs, PDType1Font.HELVETICA, 10f, margin + (3 * colW) + 10f, y - 30f, String.format("%,.0f L", totalKl * 1000.0), Color.BLACK);

                y -= (meterBoxH + 18f);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 11f, margin, y, "ITEMIZED CHARGES BREAKDOWN (TARIFF PLANS)", new Color(15, 23, 42));
                y -= 14f;

                float thH = 20f;
                drawRect(cs, margin, y - thH, contentWidth, thH, new Color(241, 245, 249), new Color(203, 213, 225));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 10f, y - 13f, "Charge Item Description", new Color(71, 85, 105));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 230f, y - 13f, "Volume / Plan", new Color(71, 85, 105));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 340f, y - 13f, "Rate", new Color(71, 85, 105));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 440f, y - 13f, "Amount (INR)", new Color(71, 85, 105));
                y -= thH;

                double baseRate = bill.getBaseRatePerKl() != null && bill.getBaseRatePerKl() > 0 ? bill.getBaseRatePerKl() : (bill.getRatePerKl() != null && bill.getRatePerKl() > 0 ? bill.getRatePerKl() : 20.0);
                double excessRate = bill.getExcessRatePerKl() != null && bill.getExcessRatePerKl() > 0 ? bill.getExcessRatePerKl() : 35.0;

                double baseKl = bill.getBaseConsumptionKl() != null ? bill.getBaseConsumptionKl() : 0.0;
                double excessKl = bill.getExcessConsumptionKl() != null ? bill.getExcessConsumptionKl() : 0.0;

                if (baseKl == 0.0 && totalKl > 0.0) {
                    baseKl = Math.min(totalKl, 10.0);
                    excessKl = Math.max(0.0, totalKl - 10.0);
                }

                double baseCharges = bill.getBaseCharges() != null && bill.getBaseCharges() > 0 ? bill.getBaseCharges() : Math.round(baseKl * baseRate * 100.0) / 100.0;
                double excessCharges = bill.getExcessCharges() != null && bill.getExcessCharges() > 0 ? bill.getExcessCharges() : Math.round(excessKl * excessRate * 100.0) / 100.0;

                if (bill.getWaterCharges() != null && bill.getWaterCharges() > 0) {
                    if (Math.abs((baseCharges + excessCharges) - bill.getWaterCharges()) > 0.05) {
                        if (excessKl > 0) {
                            baseCharges = Math.min(bill.getWaterCharges(), Math.round(baseKl * baseRate * 100.0) / 100.0);
                            excessCharges = Math.max(0.0, Math.round((bill.getWaterCharges() - baseCharges) * 100.0) / 100.0);
                            excessRate = Math.round((excessCharges / excessKl) * 100.0) / 100.0;
                        } else {
                            baseCharges = bill.getWaterCharges();
                            excessCharges = 0.0;
                        }
                    }
                }

                double sharedArea = bill.getSharedAreaAllocation() != null ? bill.getSharedAreaAllocation() : 0.0;
                double fixedCharges = bill.getFixedCharges() != null && bill.getFixedCharges() > 0 ? bill.getFixedCharges() : 50.0;
                double adjustments = bill.getAdjustments() != null ? bill.getAdjustments() : 0.0;
                double totalAmount = bill.getTotalAmount() != null && bill.getTotalAmount() > 0 
                        ? bill.getTotalAmount() 
                        : Math.round((baseCharges + excessCharges + sharedArea + fixedCharges + adjustments) * 100.0) / 100.0;

                y = drawTableRow(cs, margin, contentWidth, y, "Tariff Plan - Base Slab Consumption (<= 10 kL)", String.format("%.2f kL", baseKl), String.format("INR %.2f/kL", baseRate), String.format("INR %.2f", baseCharges), false);
                y = drawTableRow(cs, margin, contentWidth, y, "Tariff Plan - Excess Slab Consumption (> 10 kL)", String.format("%.2f kL", excessKl), String.format("INR %.2f/kL", excessRate), String.format("INR %.2f", excessCharges), true);
                y = drawTableRow(cs, margin, contentWidth, y, "Tariff Plan - Common Area & Shared Water Allocation", "Proportional", "-", String.format("INR %.2f", sharedArea), false);
                y = drawTableRow(cs, margin, contentWidth, y, "Tariff Plan - Fixed System Maintenance Fee", "Standard", "-", String.format("INR %.2f", fixedCharges), true);

                if (adjustments != 0.0) {
                    y = drawTableRow(cs, margin, contentWidth, y, "Past Arrears / Billing Adjustments", "Adjustment", "-", String.format("INR %.2f", adjustments), false);
                }

                float totalH = 26f;
                drawRect(cs, margin, y - totalH, contentWidth, totalH, new Color(238, 242, 255), new Color(199, 210, 254));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 10f, margin + 12f, y - 17f, "TOTAL AMOUNT PAYABLE", new Color(30, 58, 138));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 12f, margin + 410f, y - 17f, String.format("INR %,.2f", totalAmount), new Color(30, 58, 138));
                y -= (totalH + 18f);

                float payBoxH = 95f;
                drawRect(cs, margin, y - payBoxH, contentWidth, payBoxH, new Color(248, 250, 252), new Color(226, 232, 240));
                drawText(cs, PDType1Font.HELVETICA_BOLD, 9f, margin + 12f, y - 16f, "PAYMENT INSTRUCTIONS & ACCEPTED MODES", new Color(15, 23, 42));

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 32f, "1. Unified Payments Interface (UPI):", new Color(30, 58, 138));
                drawText(cs, PDType1Font.HELVETICA, 8f, margin + 175f, y - 32f, "VPA: watermng.sp@icici | Scan & Pay via GPay / PhonePe / Paytm", Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 48f, "2. Direct Bank Transfer (NEFT/IMPS):", new Color(30, 58, 138));
                drawText(cs, PDType1Font.HELVETICA, 8f, margin + 175f, y - 48f, "A/C: 50100428912345 | Bank: HDFC Bank | IFSC: HDFC0001234", Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin + 12f, y - 64f, "3. Resident Web Portal:", new Color(30, 58, 138));
                drawText(cs, PDType1Font.HELVETICA, 8f, margin + 175f, y - 64f, "Login to http://localhost:5173/bills and click Pay Now (Cards / Netbanking / UPI)", Color.BLACK);

                drawText(cs, PDType1Font.HELVETICA, 7.5f, margin + 12f, y - 82f, "Note: Cheque payments can be deposited at the Community Administrative Office with Flat Number on the reverse.", new Color(100, 116, 139));

                y -= (payBoxH + 20f);

                drawHLine(cs, margin, pageWidth - margin, y, new Color(226, 232, 240), 1f);
                y -= 14f;

                drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, margin, y, "Water Conservation Advisory:", new Color(16, 185, 129));
                drawText(cs, PDType1Font.HELVETICA, 7.5f, margin + 125f, y, "Inspect faucets regularly for hidden leaks. Timely repair saves up to 15,000 litres annually.", new Color(71, 85, 105));
                y -= 12f;
                drawText(cs, PDType1Font.HELVETICA, 7f, margin, y, "Computer generated utility billing statement. For queries or meter calibration, contact your Community Admin.", new Color(148, 163, 184));
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private float drawTableRow(PDPageContentStream cs, float x, float width, float y, String desc, String vol, String rate, String amt, boolean altBg) throws IOException {
        float rowH = 18f;
        Color bg = altBg ? new Color(248, 250, 252) : Color.WHITE;
        drawRect(cs, x, y - rowH, width, rowH, bg, new Color(241, 245, 249));

        drawText(cs, PDType1Font.HELVETICA, 8f, x + 10f, y - 12f, desc, new Color(30, 41, 59));
        drawText(cs, PDType1Font.HELVETICA, 8f, x + 230f, y - 12f, vol, new Color(71, 85, 105));
        drawText(cs, PDType1Font.HELVETICA, 8f, x + 340f, y - 12f, rate, new Color(71, 85, 105));
        drawText(cs, PDType1Font.HELVETICA_BOLD, 8f, x + 440f, y - 12f, amt, new Color(15, 23, 42));

        return y - rowH;
    }

    private void drawRect(PDPageContentStream cs, float x, float y, float w, float h, Color fill, Color stroke) throws IOException {
        cs.saveGraphicsState();
        if (fill != null) {
            cs.setNonStrokingColor(fill);
            cs.addRect(x, y, w, h);
            cs.fill();
        }
        if (stroke != null) {
            cs.setStrokingColor(stroke);
            cs.setLineWidth(0.8f);
            cs.addRect(x, y, w, h);
            cs.stroke();
        }
        cs.restoreGraphicsState();
    }

    private void drawHLine(PDPageContentStream cs, float x1, float x2, float y, Color color, float width) throws IOException {
        cs.saveGraphicsState();
        cs.setStrokingColor(color);
        cs.setLineWidth(width);
        cs.moveTo(x1, y);
        cs.lineTo(x2, y);
        cs.stroke();
        cs.restoreGraphicsState();
    }

    private void drawText(PDPageContentStream cs, PDFont font, float fontSize, float x, float y, String text, Color color) throws IOException {
        if (text == null) text = "";
        cs.saveGraphicsState();
        cs.beginText();
        cs.setFont(font, fontSize);
        cs.setNonStrokingColor(color);
        cs.newLineAtOffset(x, y);
        cs.showText(text);
        cs.endText();
        cs.restoreGraphicsState();
    }

    private String safe(String val) {
        return val != null ? val : "N/A";
    }

    private String safe(String val, String fallback) {
        return (val != null && !val.trim().isEmpty()) ? val : fallback;
    }
}
