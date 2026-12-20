package com.example.backend.apartment;

import java.time.LocalDate;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnDefault;

@Entity
@Table(name = "residents")
public class Resident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "apartment_id", nullable = false)
    private Long apartmentId;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "is_head", nullable = false)
    @ColumnDefault("false")
    private boolean isHead = false;

    @Column(name = "status", nullable = false, length = 16)
    @ColumnDefault("'ACTIVE'")
    private String status = "ACTIVE";

    @Column(name = "moved_out_on")
    private LocalDate movedOutOn;

    @Column(name = "gender", length = 8)
    private String gender;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "id_number", length = 12)
    private String idNumber;

    @Column(name = "relationship", length = 40)
    private String relationship;

    @Column(name = "moved_in_on")
    private LocalDate movedInOn;

    @Column(name = "version", nullable = false)
    @ColumnDefault("0")
    private int version = 0;

    protected Resident() { }

    public Resident(Long apartmentId, String fullName,
                    String phone, boolean isHead) {
        this.apartmentId = apartmentId;
        this.fullName = fullName;
        this.phone = phone;
        this.isHead = isHead;
    }

    public Long getId() { return id; }
    public Long getApartmentId() { return apartmentId; }
    public String getFullName() { return fullName; }
    public String getPhone() { return phone; }
    public boolean isHead() { return isHead; }
    public String getStatus() { return status; }
    public LocalDate getMovedOutOn() { return movedOutOn; }
    public String getGender() { return gender; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getIdNumber() { return idNumber; }
    public String getRelationship() { return relationship; }
    public LocalDate getMovedInOn() { return movedInOn; }
    public int getVersion() { return version; }

    public boolean isActive() {
        return "ACTIVE".equals(status);
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public void setHead(boolean head) {
        this.isHead = head;
    }

    public void setProfile(String gender, LocalDate dateOfBirth,
                           String idNumber, String relationship) {
        this.gender = gender;
        this.dateOfBirth = dateOfBirth;
        this.idNumber = idNumber;
        this.relationship = relationship;
    }

    public void setMovedInOn(LocalDate movedInOn) {
        this.movedInOn = movedInOn;
    }

    public void moveOut(LocalDate movedOutOn) {
        this.status = "MOVED_OUT";
        this.movedOutOn = movedOutOn;
        this.version++;
    }

    void bumpVersion() {
        this.version++;
    }
}