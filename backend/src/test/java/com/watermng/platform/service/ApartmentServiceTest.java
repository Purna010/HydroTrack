package com.watermng.platform.service;

import com.watermng.platform.dto.ApartmentRequest;
import com.watermng.platform.model.Apartment;
import com.watermng.platform.repository.ApartmentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ApartmentServiceTest {

    @Mock
    private ApartmentRepository apartmentRepository;

    @Mock
    private com.watermng.platform.repository.UserRepository userRepository;

    @InjectMocks
    private ApartmentService apartmentService;

    @Test
    public void createApartment_Success() {
        ApartmentRequest request = new ApartmentRequest();
        request.setName("Royal Palms");
        request.setAddress("Bannerghatta Road");
        request.setTotalFlats(100);

        com.watermng.platform.model.User admin = new com.watermng.platform.model.User();
        admin.setId(1L);
        admin.setUsername("admin");
        admin.setRole(com.watermng.platform.model.Role.ADMIN);

        Apartment savedApartment = new Apartment();
        savedApartment.setId(1L);
        savedApartment.setName("Royal Palms");
        savedApartment.setAddress("Bannerghatta Road");
        savedApartment.setTotalFlats(100);

        when(userRepository.findAll()).thenReturn(java.util.Collections.singletonList(admin));
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(admin));
        when(apartmentRepository.save(any(Apartment.class))).thenReturn(savedApartment);

        Apartment result = apartmentService.createApartment(request);

        assertNotNull(result);
        assertEquals(1L, result.getId());
        assertEquals("Royal Palms", result.getName());
        verify(apartmentRepository, times(1)).save(any(Apartment.class));
    }

    @Test
    public void getApartmentById_Success() {
        Apartment apartment = new Apartment();
        apartment.setId(1L);
        apartment.setName("Royal Palms");

        when(apartmentRepository.findById(1L)).thenReturn(Optional.of(apartment));

        Apartment result = apartmentService.getApartmentById(1L);

        assertNotNull(result);
        assertEquals("Royal Palms", result.getName());
    }

    @Test
    public void getApartmentById_NotFound() {
        when(apartmentRepository.findById(1L)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> {
            apartmentService.getApartmentById(1L);
        });
    }
}
