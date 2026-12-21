package com.example.backend.auth;

import com.example.backend.common.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class LoginAttemptLimiter {
    private static final int MAX_CLIENTS = 10_000;
    private final Clock clock;
    private final int maxPerAccount;
    private final int maxPerAddress;
    private final LinkedHashMap<String, Window> clients = new LinkedHashMap<>(16, 0.75f, true);

    LoginAttemptLimiter(Clock clock, @Value("${app.auth.login-max-per-minute:30}") int maxPerAccount,
            @Value("${app.auth.login-max-per-minute-per-address:120}") int maxPerAddress) {
        this.clock = clock;
        if (maxPerAccount < 1 || maxPerAddress < 1) {
            throw new IllegalArgumentException("Login attempt limits must be positive");
        }
        this.maxPerAccount = maxPerAccount;
        this.maxPerAddress = maxPerAddress;
    }

    /**
     * Counts one attempt for this account at this address and one for the address as a whole. People behind one
     * proxy share an address, so failures on one account must not lock the others out.
     */
    synchronized void check(String address, String account) {
        String name = account == null ? "" : account.strip().toLowerCase(Locale.ROOT);
        // Longer names are rejected by AuthService; do not keep them in memory.
        String accountKey = address + '|' + (name.length() > 64 ? "" : name);
        Instant now = clock.instant();
        Window byAddress = current(address, now);
        Window byAccount = current(accountKey, now);
        if (byAddress.attempts() >= maxPerAddress || byAccount.attempts() >= maxPerAccount) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_LOGIN_ATTEMPTS",
                    "Vui lòng đợi một phút rồi thử đăng nhập lại.", null);
        }
        count(address, byAddress);
        count(accountKey, byAccount);
    }

    private Window current(String key, Instant now) {
        Window window = clients.get(key);
        return window == null || !now.isBefore(window.expiresAt()) ? new Window(now.plusSeconds(60), 0) : window;
    }

    private void count(String key, Window window) {
        if (!clients.containsKey(key) && clients.size() >= MAX_CLIENTS) clients.pollFirstEntry();
        clients.put(key, new Window(window.expiresAt(), window.attempts() + 1));
    }

    private record Window(Instant expiresAt, int attempts) { }
}
