package com.example.backend.auth;

import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import com.example.backend.common.ApiException;
import com.example.backend.security.TokenStore;

@Service
public class AuthService {
    private static final Set<String> ROLES = Set.of("BQL", "ACCOUNTANT");
    private final AppUserRepository users;
    private final PasswordEncoder passwords;
    private final TokenStore tokens;
    private final String dummyHash;

    public AuthService(AppUserRepository users, PasswordEncoder passwords, TokenStore tokens) {
        this.users = users;
        this.passwords = passwords;
        this.tokens = tokens;
        // Do a BCrypt comparison even for unknown accounts.
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    public LoginResponse login(LoginRequest request) {
        if (request == null) {
            throw ApiException.badBody();
        }
        if (request.username() == null || request.username().isBlank()) {
            throw ApiException.validation("username", "Vui lòng nhập tài khoản.");
        }
        if (request.username().length() > 64) {
            throw ApiException.validation("username", "Tài khoản không được dài quá 64 ký tự.");
        }
        if (request.password() == null || request.password().isBlank()) {
            throw ApiException.validation("password", "Vui lòng nhập mật khẩu.");
        }
        if (request.password().length() > 72 || request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw ApiException.validation("password", "Mật khẩu vượt quá độ dài cho phép.");
        }

        String username = request.username().strip();
        AppUser user = users.findByUsername(username).orElse(null);
        String hash = user == null ? dummyHash : user.getPasswordHash();
        boolean matches;
        try {
            matches = passwords.matches(request.password(), hash);
        } catch (IllegalArgumentException ex) {
            // Malformed hashes/unsupported password input must never expose internals.
            matches = false;
        }
        if (user == null || !user.isActive() || !user.getUsername().equals(username)
                || !matches || !ROLES.contains(user.getRoleCode())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS",
                    "Tài khoản hoặc mật khẩu không đúng.", null);
        }

        UserDto dto = new UserDto(user.getId(), user.getUsername(), user.getRoleCode());
        TokenStore.IssuedToken token = tokens.issue(dto, user.getSessionChangedAt());
        return new LoginResponse(token.value(), "Bearer", token.expiresIn(), dto);
    }

    public void revokeUserSessionsAfterCommit(long userId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            throw new IllegalStateException("Account changes require a transaction");
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                tokens.revokeAllForUser(userId);
            }
        });
    }
}
