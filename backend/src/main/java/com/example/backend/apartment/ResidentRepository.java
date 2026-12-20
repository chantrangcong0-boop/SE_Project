package com.example.backend.apartment;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

public interface ResidentRepository
        extends JpaRepository<Resident, Long> {

    List<Resident> findAllByApartmentIdOrderByIdAsc(
            long apartmentId);

    boolean existsByApartmentId(long apartmentId);

    @Query("""
        SELECT COUNT(r)
        FROM Resident r
        WHERE r.apartmentId = :apartmentId
          AND r.isHead = true
          AND r.status = 'ACTIVE'
        """)
    long countActiveHeads(
            @Param("apartmentId") long apartmentId);

    @Query("""
        SELECT COUNT(r)
        FROM Resident r
        WHERE r.idNumber = :idNumber
          AND r.status = 'ACTIVE'
          AND r.id <> :excludedId
        """)
    long countActiveByIdNumber(
            @Param("idNumber") String idNumber,
            @Param("excludedId") long excludedId);

    @Query("SELECT r.apartmentId FROM Resident r WHERE r.id = :id")
    Optional<Long> findApartmentIdById(@Param("id") long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(
            name = "jakarta.persistence.cache.storeMode",
            value = "REFRESH"))
    @Query("SELECT r FROM Resident r WHERE r.id = :id")
    Optional<Resident> findLockedById(@Param("id") long id);
}