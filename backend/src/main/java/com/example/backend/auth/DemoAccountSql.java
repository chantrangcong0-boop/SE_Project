package com.example.backend.auth;

import java.nio.charset.StandardCharsets;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Offline helper for a freshly provisioned local demo database. */
public final class DemoAccountSql {
    private DemoAccountSql() { }

    public static void main(String[] args) {
        String bql = password("AN_CU_BQL_PASSWORD");
        String accountant = password("AN_CU_ACCOUNTANT_PASSWORD");
        if (bql.equals(accountant)) throw new IllegalArgumentException("Use distinct demo passwords.");
        var bcrypt = new BCryptPasswordEncoder(12);
        System.out.printf("""
                INSERT INTO app_users (id, username, password_hash, role_code) VALUES
                (1, 'demo_bql', '%s', 'BQL'), (2, 'demo_ketoan', '%s', 'ACCOUNTANT');
                """, bcrypt.encode(bql), bcrypt.encode(accountant));
    }

    private static String password(String variable) {
        String value = System.getenv(variable);
        if (value == null || value.isBlank() || value.length() < 12
                || value.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException(variable + " must contain 12 characters or more and at most 72 UTF-8 bytes.");
        }
        return value;
    }
}
