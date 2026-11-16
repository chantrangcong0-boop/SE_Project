package com.example.backend.apartment;

import java.math.BigDecimal;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "apartments")
public class Apartment {
    @Id
    private Long id;

    @Column(nullable = false, length = 32)
    private String code;

    @Column(name = "area_m2", nullable = false, precision = 8, scale = 2)
    private BigDecimal areaM2;

    protected Apartment() { }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public BigDecimal getAreaM2() { return areaM2; }
}
