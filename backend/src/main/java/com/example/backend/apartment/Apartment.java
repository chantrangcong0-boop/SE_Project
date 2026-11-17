package com.example.backend.apartment;

import java.math.BigDecimal;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "apartments")
public class Apartment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32, updatable = false)
    private String code;

    @Column(name = "area_m2", nullable = false, precision = 8, scale = 2)
    private BigDecimal areaM2;

    protected Apartment() { }

    Apartment(String code, BigDecimal areaM2) {
        this.code = code;
        this.areaM2 = areaM2;
    }

    void setAreaM2(BigDecimal areaM2) { this.areaM2 = areaM2; }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public BigDecimal getAreaM2() { return areaM2; }
}
