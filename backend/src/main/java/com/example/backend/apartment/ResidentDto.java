package com.example.backend.apartment;

import java.time.LocalDate;

public record ResidentDto(
        long id,
        long apartmentId,
        String fullName,
        String phone,
        boolean isHead,
        String status,
        LocalDate movedOutOn
) {
    static ResidentDto from(Resident resident) {
        return new ResidentDto(
                resident.getId(),
                resident.getApartmentId(),
                resident.getFullName(),
                resident.getPhone(),
                resident.isHead(),
                resident.getStatus(),
                resident.getMovedOutOn()
        );
    }
}