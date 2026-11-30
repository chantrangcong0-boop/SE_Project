package com.example.backend.auth;

import com.example.backend.common.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class LoginAttemptLimiter {
    private static final int MAX_CLIENTS = 10_000;
    private final Clock clock;
    private final int maxAttempts;
    private final LinkedHashMap<String, Window> clients = new LinkedHashMap<>(16, 0.75f, true);

    LoginAttemptLimiter(Clock clock, @Value("${app.auth.login-max-per-minute:30}") int maxAttempts) {
        this.clock = clock;
        if (maxAttempts < 1) throw new IllegalArgumentException("Login attempt limit must be positive");
        this.maxAttempts = maxAttempts;
    }

    synchronized void check(String client) {
        Instant now = clock.instant();
        Window window = clients.get(client);
        if (window == null || !now.isBefore(window.expiresAt())) {
            if (window == null && clients.size() >= MAX_CLIENTS) clients.pollFirstEntry();
            clients.put(client, new Window(now.plusSeconds(60), 1));
            return;
        }
        if (window.attempts() >= maxAttempts) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_LOGIN_ATTEMPTS",
                    "Vui lòng đợi một phút rồi thử đăng nhập lại.", null);
        }
        clients.put(client, new Window(window.expiresAt(), window.attempts() + 1));
    }

    private record Window(Instant expiresAt, int attempts) { }
}
