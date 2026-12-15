package com.watermng.platform.controller;

import com.watermng.platform.dto.ApartmentRequest;
import com.watermng.platform.model.Apartment;
import com.watermng.platform.service.ApartmentService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/apartments")
public class ApartmentController {

    @Autowired
    private ApartmentService apartmentService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'PLATFORM_ADMIN')")
    public ResponseEntity<?> createApartment(@Valid @RequestBody ApartmentRequest request, Principal principal) {
        try {
            Apartment apartment = apartmentService.createApartment(request, principal.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(apartment);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getApartmentById(@PathVariable Long id) {
        try {
            Apartment apartment = apartmentService.getApartmentById(id);
            return ResponseEntity.ok(apartment);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<List<Apartment>> getAllApartments(Principal principal) {
        if (principal == null) {
            return ResponseEntity.ok(List.of());
        }
        List<Apartment> apartments = apartmentService.getApartmentsByAdmin(principal.getName());
        return ResponseEntity.ok(apartments);
    }
}
