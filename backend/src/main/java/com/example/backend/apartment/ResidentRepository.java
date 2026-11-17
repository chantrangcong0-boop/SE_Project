package com.example.backend.apartment;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidentRepository extends JpaRepository<Resident, Long> {
    List<Resident> findAllByApartmentIdOrderByIdAsc(long apartmentId);
    boolean existsByApartmentId(long apartmentId);
}
