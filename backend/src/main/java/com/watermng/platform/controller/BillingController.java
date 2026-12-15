package com.watermng.platform.controller;

import com.watermng.platform.dto.GenerateBillRequest;
import com.watermng.platform.dto.UpdatePaymentStatusRequest;
import com.watermng.platform.model.Bill;
import com.watermng.platform.model.PaymentStatus;
import com.watermng.platform.service.BillingService;
import com.watermng.platform.service.PdfInvoiceService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    @Autowired
    private BillingService billingService;

    @Autowired
    private PdfInvoiceService pdfInvoiceService;

    @PostMapping("/generate")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> generateBills(@Valid @RequestBody GenerateBillRequest request, Principal principal) {
        try {
            List<Bill> bills = billingService.generateBillsForApartment(request, principal.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(bills);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to generate bills: " + e.getMessage()));
        }
    }

    @GetMapping("/apartment/{apartmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> getApartmentBills(
            @PathVariable Long apartmentId,
            @RequestParam(required = false) Long billingCycleId,
            @RequestParam(required = false) PaymentStatus status,
            Principal principal) {
        try {
            List<Bill> bills = billingService.getBillsByApartment(apartmentId, billingCycleId, status, principal.getName());
            return ResponseEntity.ok(bills);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/{billId}/status")
    public ResponseEntity<?> updatePaymentStatus(
            @PathVariable Long billId,
            @Valid @RequestBody UpdatePaymentStatusRequest request,
            Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthController.MessageResponse("Unauthorized"));
        }
        try {
            Bill updatedBill = billingService.updatePaymentStatus(billId, request, principal.getName());
            return ResponseEntity.ok(updatedBill);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to update status: " + e.getMessage()));
        }
    }

    @PostMapping("/{billId}/pay-razorpay")
    public ResponseEntity<?> payRazorpay(
            @PathVariable Long billId,
            @RequestBody(required = false) UpdatePaymentStatusRequest request,
            Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthController.MessageResponse("Unauthorized"));
        }
        try {
            Bill updatedBill = billingService.processRazorpayPayment(billId, request, principal.getName());
            return ResponseEntity.ok(updatedBill);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to process payment: " + e.getMessage()));
        }
    }

    @PostMapping("/{billId}/verify")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> verifyPayment(
            @PathVariable Long billId,
            Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthController.MessageResponse("Unauthorized"));
        }
        try {
            Bill updatedBill = billingService.verifyPayment(billId, principal.getName());
            return ResponseEntity.ok(updatedBill);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to verify payment: " + e.getMessage()));
        }
    }

    @GetMapping("/resident")
    public ResponseEntity<?> getResidentBills(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthController.MessageResponse("Unauthorized"));
        }
        try {
            List<Bill> bills = billingService.getBillsForResident(principal.getName());
            return ResponseEntity.ok(bills);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to fetch resident bills: " + e.getMessage()));
        }
    }

    @GetMapping("/{billId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESIDENT', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> getBillDetails(@PathVariable Long billId, Principal principal) {
        try {
            Bill bill = billingService.getBillById(billId, principal.getName());
            return ResponseEntity.ok(bill);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @GetMapping("/{billId}/invoice-pdf")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESIDENT', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> downloadInvoicePdf(@PathVariable Long billId, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthController.MessageResponse("Unauthorized"));
        }
        try {
            Bill bill = billingService.getBillById(billId, principal.getName());
            byte[] pdfBytes = pdfInvoiceService.generateInvoicePdf(bill);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            String filename = "Invoice-" + (bill.getInvoiceNumber() != null ? bill.getInvoiceNumber() : billId) + ".pdf";
            headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
            return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to generate PDF invoice: " + e.getMessage()));
        }
    }

    @GetMapping("/cycles/apartment/{apartmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESIDENT', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> getApartmentCycles(@PathVariable Long apartmentId) {
        try {
            return ResponseEntity.ok(billingService.getCyclesByApartment(apartmentId));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to fetch cycles: " + e.getMessage()));
        }
    }

    @PostMapping("/cycles/open")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> openBillingCycle(
            @Valid @RequestBody com.watermng.platform.dto.OpenBillingCycleRequest request,
            Principal principal) {
        try {
            com.watermng.platform.model.BillingCycle cycle = billingService.openNewCycle(request, principal.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(cycle);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to open cycle: " + e.getMessage()));
        }
    }

    @PostMapping("/cycles/{cycleId}/finalize")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> finalizeBillingCycle(@PathVariable Long cycleId, Principal principal) {
        try {
            com.watermng.platform.model.BillingCycle cycle = billingService.finalizeCycle(cycleId, principal.getName());
            return ResponseEntity.ok(cycle);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to finalize cycle: " + e.getMessage()));
        }
    }

    @PostMapping("/cycles/{cycleId}/archive")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> archiveBillingCycle(@PathVariable Long cycleId, Principal principal) {
        try {
            com.watermng.platform.model.BillingCycle cycle = billingService.archiveCycle(cycleId, principal.getName());
            return ResponseEntity.ok(cycle);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthController.MessageResponse("Failed to archive cycle: " + e.getMessage()));
        }
    }
}
