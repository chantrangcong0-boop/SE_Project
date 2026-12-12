package com.example.backend.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import com.example.backend.auth.UserDto;

@Component
public class TokenStore {
    private static final int MAX_SESSIONS = 10_000;
    private static final int MAX_PER_USER = 8;
    private final LinkedHashMap<String, AuthSession> sessions = new LinkedHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final long ttlSeconds;
    private final Clock clock;

    public TokenStore(@Value("${app.auth.token-ttl-seconds:1800}") long ttlSeconds, Clock clock) {
        if (ttlSeconds < 1) {
            throw new IllegalArgumentException("Token TTL must be positive");
        }
        this.ttlSeconds = ttlSeconds;
        this.clock = clock;
    }

    public synchronized IssuedToken issue(UserDto user, LocalDateTime accountVersion) {
        var owned = sessions.entrySet().stream()
                .filter(entry -> entry.getValue().user().id() == user.id())
                .map(Map.Entry::getKey).toList();
        if (owned.size() >= MAX_PER_USER) sessions.remove(owned.getFirst());
        if (sessions.size() >= MAX_SESSIONS) sessions.pollFirstEntry();
        byte[] bytes = new byte[32];
        String token;
        AuthSession session = new AuthSession(user, clock.instant().plusSeconds(ttlSeconds), accountVersion);
        do {
            random.nextBytes(bytes);
            token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        } while (sessions.putIfAbsent(digest(token), session) != null);
        return new IssuedToken(token, ttlSeconds);
    }

    public synchronized Optional<AuthSession> find(String token) {
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) {
            return Optional.empty();
        }
        String key = digest(token);
        AuthSession session = sessions.get(key);
        if (session == null) {
            return Optional.empty();
        }
        if (!clock.instant().isBefore(session.expiresAt())) {
            sessions.remove(key, session);
            return Optional.empty();
        }
        return Optional.of(session);
    }

    public synchronized void revoke(String token) {
        if (token != null) sessions.remove(digest(token));
    }

    public synchronized void revokeAllForUser(long userId) {
        sessions.entrySet().removeIf(entry -> entry.getValue().user().id() == userId);
    }

    @Scheduled(fixedDelay = 60_000)
    public synchronized void purgeExpired() {
        Instant now = clock.instant();
        sessions.entrySet().removeIf(entry -> !now.isBefore(entry.getValue().expiresAt()));
    }

    private String digest(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }

    public record IssuedToken(String value, long expiresIn) {
        @Override
        public String toString() {
            return "IssuedToken[value=REDACTED, expiresIn=" + expiresIn + "]";
        }
    }
}
