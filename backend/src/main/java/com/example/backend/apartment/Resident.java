package com.example.backend.apartment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "residents")
public class Resident {
    @Id
    private Long id;

    @Column(name = "apartment_id", nullable = false)
    private Long apartmentId;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    protected Resident() { }

    public Long getId() { return id; }
    public Long getApartmentId() { return apartmentId; }
    public String getFullName() { return fullName; }
}
