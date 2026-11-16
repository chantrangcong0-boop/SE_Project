package com.example.backend.apartment;

public record ResidentDto(long id, long apartmentId, String fullName) {
    static ResidentDto from(Resident resident) {
        return new ResidentDto(resident.getId(), resident.getApartmentId(), resident.getFullName());
    }
}
