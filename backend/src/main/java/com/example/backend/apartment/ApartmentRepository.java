package com.example.backend.apartment;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface ApartmentRepository extends JpaRepository<Apartment, Long> {
    List<Apartment> findAllByOrderByCodeAscIdAsc();
    Optional<Apartment> findByCodeIgnoreCase(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Apartment> findOneById(long id);
}
