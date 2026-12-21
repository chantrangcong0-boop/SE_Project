package com.example.backend.apartment;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.Test;

class ApartmentServiceTest {
    @Test
    void rejectsDatabaseMatchThatIsNotExactAfterApplicationNormalization() {
        ApartmentRepository apartments = mock(ApartmentRepository.class);
        ResidentRepository residents = mock(ResidentRepository.class);
        Apartment databaseMatch = mock(Apartment.class);
        when(databaseMatch.getId()).thenReturn(101L);
        when(databaseMatch.getCode()).thenReturn("A101");
        when(apartments.findByCodeIgnoreCase("A10¹"))
                .thenReturn(Optional.of(databaseMatch));

        ApartmentService service = new ApartmentService(apartments, residents);

        assertTrue(service.list("A10¹").isEmpty());
    }
}
