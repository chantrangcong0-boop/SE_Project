package com.example.backend.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.example.backend.common.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class LoginAttemptLimiterTest {
    @Test
    void boundsAttemptsPerAccountAtOneAddress() {
        var limiter = limiter(2, 10);
        limiter.check("192.0.2.1", "demo_bql");
        limiter.check("192.0.2.1", " DEMO_BQL ");
        assertBlocked(limiter, "192.0.2.1", "demo_bql");
        limiter.check("192.0.2.2", "demo_bql");
    }

    @Test
    void failuresOnOneAccountDoNotBlockAnotherAtTheSameAddress() {
        var limiter = limiter(2, 10);
        limiter.check("192.0.2.1", "demo_bql");
        limiter.check("192.0.2.1", "demo_bql");
        for (int i = 0; i < 20; i++) assertBlocked(limiter, "192.0.2.1", "demo_bql");
        limiter.check("192.0.2.1", "demo_ketoan");
    }

    @Test
    void boundsAttemptsAcrossAccountsAtOneAddress() {
        var limiter = limiter(2, 3);
        limiter.check("192.0.2.1", "a");
        limiter.check("192.0.2.1", "b");
        limiter.check("192.0.2.1", null);
        assertBlocked(limiter, "192.0.2.1", "c");
        limiter.check("192.0.2.2", "c");
    }

    private static LoginAttemptLimiter limiter(int perAccount, int perAddress) {
        return new LoginAttemptLimiter(Clock.fixed(Instant.EPOCH, ZoneOffset.UTC), perAccount, perAddress);
    }

    private static void assertBlocked(LoginAttemptLimiter limiter, String address, String account) {
        var error = assertThrows(ApiException.class, () -> limiter.check(address, account));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, error.getStatus());
    }
}
