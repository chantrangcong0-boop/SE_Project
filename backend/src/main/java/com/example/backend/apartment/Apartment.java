package com.example.backend.apartment;

import java.math.BigDecimal;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnDefault;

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

    @Column(nullable = false)
    @ColumnDefault("0")
    private int version;

    protected Apartment() { }

    Apartment(String code, BigDecimal areaM2) {
        this.code = code;
        this.areaM2 = areaM2;
    }

    /** QĐ-V2-07: a real change of area moves the row to its next version. */
    void changeArea(BigDecimal areaM2) {
        this.areaM2 = areaM2;
        this.version++;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public BigDecimal getAreaM2() { return areaM2; }
    public int getVersion() { return version; }
}
