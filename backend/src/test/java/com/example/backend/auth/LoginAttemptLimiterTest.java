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
    void boundsAttemptsPerClient() {
        var limiter = new LoginAttemptLimiter(Clock.fixed(Instant.EPOCH, ZoneOffset.UTC), 2);
        limiter.check("192.0.2.1");
        limiter.check("192.0.2.1");
        var error = assertThrows(ApiException.class, () -> limiter.check("192.0.2.1"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, error.getStatus());
        limiter.check("192.0.2.2");
    }
}
