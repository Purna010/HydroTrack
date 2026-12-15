package com.watermng.platform.controller;

import com.watermng.platform.dto.AssignResidentRequest;
import com.watermng.platform.dto.HouseholdRequest;
import com.watermng.platform.dto.MeterConfigRequest;
import com.watermng.platform.model.Household;
import com.watermng.platform.service.HouseholdService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
public class HouseholdController {

    @Autowired
    private HouseholdService householdService;

    @PostMapping("/apartments/{apartmentId}/households")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createHousehold(@PathVariable Long apartmentId, @Valid @RequestBody HouseholdRequest request) {
        try {
            Household household = householdService.createHousehold(apartmentId, request);
            return ResponseEntity.status(HttpStatus.CREATED).body(household);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @GetMapping("/apartments/{apartmentId}/households")
    public ResponseEntity<List<Household>> getHouseholdsByApartment(@PathVariable Long apartmentId) {
        List<Household> households = householdService.getHouseholdsByApartmentId(apartmentId);
        return ResponseEntity.ok(households);
    }

    @GetMapping("/households/{id}")
    public ResponseEntity<?> getHouseholdById(@PathVariable Long id) {
        try {
            Household household = householdService.getHouseholdById(id);
            return ResponseEntity.ok(household);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/households/{householdId}/assign-resident")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> assignResident(@PathVariable Long householdId, @Valid @RequestBody AssignResidentRequest request) {
        try {
            householdService.assignResident(householdId, request);
            return ResponseEntity.ok(new AuthController.MessageResponse("Resident assigned successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/households/{householdId}/meter-config")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> configureMeter(@PathVariable Long householdId, @Valid @RequestBody MeterConfigRequest request) {
        try {
            Household household = householdService.configureMeter(householdId, request);
            return ResponseEntity.ok(household);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new AuthController.MessageResponse(e.getMessage()));
        }
    }
}
