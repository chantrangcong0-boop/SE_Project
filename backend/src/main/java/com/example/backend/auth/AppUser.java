package com.example.backend.auth;

import java.time.LocalDateTime;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnDefault;

@Entity
@Table(name = "app_users")
public class AppUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 64)
    private String username;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "role_code", nullable = false, length = 16)
    private String roleCode;

    @Column(nullable = false)
    @ColumnDefault("true")
    private boolean active;

    @Column(name = "session_changed_at", nullable = false,
            columnDefinition = "TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)")
    private LocalDateTime sessionChangedAt;

    protected AppUser() { }

    AppUser(String username, String passwordHash, String roleCode, LocalDateTime sessionChangedAt) {
        this.username = username;
        this.passwordHash = passwordHash;
        this.roleCode = roleCode;
        this.active = true;
        this.sessionChangedAt = sessionChangedAt;
    }

    void changeActive(boolean active, LocalDateTime version) {
        this.active = active;
        this.sessionChangedAt = version;
    }

    void resetPassword(String passwordHash, LocalDateTime version) {
        this.passwordHash = passwordHash;
        this.sessionChangedAt = version;
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public String getPasswordHash() { return passwordHash; }
    public String getRoleCode() { return roleCode; }
    public boolean isActive() { return active; }
    public LocalDateTime getSessionChangedAt() { return sessionChangedAt; }
}
