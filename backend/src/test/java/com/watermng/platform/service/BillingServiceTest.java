package com.watermng.platform.service;

import com.watermng.platform.dto.UpdatePaymentStatusRequest;
import com.watermng.platform.model.*;
import com.watermng.platform.repository.BillRepository;
import com.watermng.platform.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BillingServiceTest {

    @Mock
    private BillRepository billRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private BillingService billingService;

    private Household household;
    private User residentUser;
    private User adminUser;
    private Bill bill;

    @BeforeEach
    public void setup() {
        household = new Household();
        household.setId(10L);
        household.setFlatNumber("SP-101");

        residentUser = new User();
        residentUser.setId(100L);
        residentUser.setUsername("Sripurna");
        residentUser.setRole(Role.RESIDENT);
        residentUser.setHousehold(household);

        adminUser = new User();
        adminUser.setId(200L);
        adminUser.setUsername("Harish Pillai");
        adminUser.setRole(Role.ADMIN);

        bill = new Bill();
        bill.setId(1L);
        bill.setInvoiceNumber("INV-2026-001");
        bill.setHousehold(household);
        bill.setTotalAmount(450.0);
        bill.setStatus(PaymentStatus.UNPAID);
        bill.setDueDate(LocalDate.now().plusDays(15));
        bill.setVerifiedByAdmin(false);
    }

    @Test
    public void processRazorpayPayment_Success() {
        when(billRepository.findById(1L)).thenReturn(Optional.of(bill));
        when(userRepository.findByUsername("Sripurna")).thenReturn(Optional.of(residentUser));
        when(billRepository.save(any(Bill.class))).thenAnswer(i -> i.getArgument(0));

        UpdatePaymentStatusRequest req = new UpdatePaymentStatusRequest();
        req.setStatus(PaymentStatus.PAID);
        req.setPaymentMethod("RAZORPAY_UPI");
        req.setNotes("Payment Ref: pay_RzP12345");

        Bill updated = billingService.processRazorpayPayment(1L, req, "Sripurna");

        assertNotNull(updated);
        assertEquals(PaymentStatus.PAID, updated.getStatus());
        assertEquals("RAZORPAY_UPI", updated.getPaymentMethod());
        assertEquals("Payment Ref: pay_RzP12345", updated.getNotes());
        assertNotNull(updated.getPaidAt());
        assertFalse(updated.getVerifiedByAdmin());
    }

    @Test
    public void processRazorpayPayment_UnauthorizedDifferentHousehold() {
        Household otherHousehold = new Household();
        otherHousehold.setId(99L);
        residentUser.setHousehold(otherHousehold);

        when(billRepository.findById(1L)).thenReturn(Optional.of(bill));
        when(userRepository.findByUsername("Sripurna")).thenReturn(Optional.of(residentUser));

        UpdatePaymentStatusRequest req = new UpdatePaymentStatusRequest();
        req.setStatus(PaymentStatus.PAID);
        req.setPaymentMethod("RAZORPAY");

        assertThrows(IllegalArgumentException.class, () -> {
            billingService.processRazorpayPayment(1L, req, "Sripurna");
        });
    }

    @Test
    public void verifyPayment_Success() {
        bill.setStatus(PaymentStatus.PAID);
        bill.setPaymentMethod("RAZORPAY");
        bill.setNotes("Payment Ref: pay_RzP12345");
        bill.setVerifiedByAdmin(false);

        when(billRepository.findById(1L)).thenReturn(Optional.of(bill));
        when(userRepository.findByUsername("Harish Pillai")).thenReturn(Optional.of(adminUser));
        when(billRepository.save(any(Bill.class))).thenAnswer(i -> i.getArgument(0));

        Bill verified = billingService.verifyPayment(1L, "Harish Pillai");

        assertNotNull(verified);
        assertEquals(PaymentStatus.PAID, verified.getStatus());
        assertTrue(verified.getVerifiedByAdmin());
        assertTrue(verified.getNotes().contains("Verified by Admin: Harish Pillai"));
    }

    @Test
    public void updatePaymentStatus_AdminDirectPay_Success() {
        when(billRepository.findById(1L)).thenReturn(Optional.of(bill));
        when(userRepository.findByUsername("Harish Pillai")).thenReturn(Optional.of(adminUser));
        when(billRepository.save(any(Bill.class))).thenAnswer(i -> i.getArgument(0));

        UpdatePaymentStatusRequest req = new UpdatePaymentStatusRequest();
        req.setStatus(PaymentStatus.PAID);
        req.setPaymentMethod("CASH");
        req.setNotes("Collected cash at association office");

        Bill updated = billingService.updatePaymentStatus(1L, req, "Harish Pillai");

        assertNotNull(updated);
        assertEquals(PaymentStatus.PAID, updated.getStatus());
        assertEquals("CASH", updated.getPaymentMethod());
        assertTrue(updated.getVerifiedByAdmin());
    }
}
