package com.watermng.platform.service;

import com.watermng.platform.model.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class PdfInvoiceServiceTest {

    private PdfInvoiceService pdfInvoiceService;

    @BeforeEach
    void setUp() {
        pdfInvoiceService = new PdfInvoiceService();
    }

    @Test
    void testGenerateInvoicePdf_Success() throws IOException {
        Apartment apt = new Apartment();
        apt.setName("SP Apartments");
        apt.setAddress("123 Lakeview Road, Bangalore");

        Household hh = new Household();
        hh.setFlatNumber("SP-101");
        hh.setResidentName("Sripurna");
        hh.setResidentEmail("resident@example.com");
        hh.setFlatSizeSqft(1250.0);
        hh.setMeterNumber("WM-SP-101");
        hh.setMeterStatus(MeterStatus.ACTIVE);
        hh.setApartment(apt);

        BillingCycle cycle = new BillingCycle();
        cycle.setName("August 2026 Cycle");
        cycle.setStartDate(LocalDate.of(2026, 8, 1));
        cycle.setEndDate(LocalDate.of(2026, 8, 31));
        cycle.setApartment(apt);

        Bill bill = new Bill();
        bill.setInvoiceNumber("INV-202608-SP101");
        bill.setHousehold(hh);
        bill.setBillingCycle(cycle);
        bill.setPreviousReading(120.0);
        bill.setCurrentReading(134.5);
        bill.setTotalConsumptionKl(14.5);
        bill.setBaseConsumptionKl(10.0);
        bill.setExcessConsumptionKl(4.5);
        bill.setBaseRatePerKl(20.0);
        bill.setExcessRatePerKl(35.0);
        bill.setBaseCharges(200.0);
        bill.setExcessCharges(157.5);
        bill.setWaterCharges(357.5);
        bill.setFixedCharges(50.0);
        bill.setSharedAreaAllocation(75.0);
        bill.setAdjustments(0.0);
        bill.setTotalAmount(482.5);
        bill.setBillDate(LocalDate.of(2026, 9, 1));
        bill.setDueDate(LocalDate.of(2026, 9, 15));
        bill.setStatus(PaymentStatus.PAID);
        bill.setPaidAt(LocalDateTime.of(2026, 9, 5, 14, 30));
        bill.setPaymentMethod("UPI (GPay / PhonePe)");

        byte[] pdfBytes = pdfInvoiceService.generateInvoicePdf(bill);

        assertNotNull(pdfBytes);
        assertTrue(pdfBytes.length > 500);
        String header = new String(pdfBytes, 0, 5);
        assertEquals("%PDF-", header);
    }

    @Test
    void testGenerateInvoicePdf_NullBillThrows() {
        assertThrows(IllegalArgumentException.class, () -> {
            pdfInvoiceService.generateInvoicePdf(null);
        });
    }

    @Test
    void testGenerateInvoicePdf_UnpaidBillWithDefaults() throws IOException {
        Bill bill = new Bill();
        bill.setInvoiceNumber("INV-UNPAID-001");
        bill.setTotalAmount(150.0);
        bill.setStatus(PaymentStatus.UNPAID);

        byte[] pdfBytes = pdfInvoiceService.generateInvoicePdf(bill);

        assertNotNull(pdfBytes);
        assertTrue(pdfBytes.length > 500);
        assertEquals("%PDF-", new String(pdfBytes, 0, 5));
    }
}
