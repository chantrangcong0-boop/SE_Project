package com.example.backend.apartment;

import java.math.BigDecimal;

public record ApartmentDto(long id, String code, BigDecimal areaM2) {
    static ApartmentDto from(Apartment apartment) {
        return new ApartmentDto(apartment.getId(), apartment.getCode(), apartment.getAreaM2());
    }
}
