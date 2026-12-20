package com.example.backend.apartment;

import java.time.LocalDate;

public record ResidentDto(
        long id,
        long apartmentId,
        String fullName,
        String phone,
        boolean isHead,
        String status,
        LocalDate movedOutOn,
        String gender,
        LocalDate dateOfBirth,
        String idNumber,
        String relationship,
        LocalDate movedInOn,
        int version
) {
    static ResidentDto from(Resident resident) {
        return new ResidentDto(
                resident.getId(),
                resident.getApartmentId(),
                resident.getFullName(),
                resident.getPhone(),
                resident.isHead(),
                resident.getStatus(),
                resident.getMovedOutOn(),
                resident.getGender(),
                resident.getDateOfBirth(),
                lastFour(resident.getIdNumber()),
                resident.getRelationship(),
                resident.getMovedInOn(),
                resident.getVersion()
        );
    }

    private static String lastFour(String idNumber) {
        if (idNumber == null) {
            return null;
        }
        return idNumber.length() > 4
                ? idNumber.substring(idNumber.length() - 4)
                : idNumber;
    }
}