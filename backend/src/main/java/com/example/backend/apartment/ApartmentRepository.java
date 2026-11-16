package com.example.backend.apartment;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApartmentRepository extends JpaRepository<Apartment, Long> {
    List<Apartment> findAllByOrderByCodeAscIdAsc();
    Optional<Apartment> findByCodeIgnoreCase(String code);
}
