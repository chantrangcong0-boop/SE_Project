package com.example.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import com.example.backend.auth.LoginRequest;
import com.example.backend.auth.LoginResponse;
import com.example.backend.auth.UserDto;

class TokenStoreTest {
    private final UserDto user = new UserDto(1, "bql_test", "BQL");

    @Test
    void issuesIndependentRandomTokensAndStoresOnlyDigests() {
        TokenStore store = new TokenStore(1800, Clock.systemUTC());
        var first = store.issue(user, LocalDateTime.MIN);
        var second = store.issue(user, LocalDateTime.MIN);
        assertThat(first.value()).matches("[A-Za-z0-9_-]{43}").isNotEqualTo(second.value());
        assertThat(first.expiresIn()).isEqualTo(1800);
        assertThat(store.find(first.value())).get().extracting(AuthSession::user).isEqualTo(user);
        Map<?, ?> sessions = (Map<?, ?>) ReflectionTestUtils.getField(store, "sessions");
        assertThat(sessions.containsKey(first.value())).isFalse();
        assertThat(sessions.containsKey(second.value())).isFalse();
    }

    @Test
    void expiresAtTheExactBoundaryWithoutSlidingOnAccess() {
        MutableClock clock = new MutableClock();
        TokenStore store = new TokenStore(1800, clock);
        var token = store.issue(user, LocalDateTime.MIN);
        clock.advance(Duration.ofSeconds(1799));
        assertThat(store.find(token.value())).isPresent();
        clock.advance(Duration.ofSeconds(1));
        assertThat(store.find(token.value())).isEmpty();
        assertThat((Map<?, ?>) ReflectionTestUtils.getField(store, "sessions")).isEmpty();
    }

    @Test
    void purgesExpiredUnusedSessions() {
        MutableClock clock = new MutableClock();
        TokenStore store = new TokenStore(1, clock);
        store.issue(user, LocalDateTime.MIN);
        clock.advance(Duration.ofSeconds(1));
        store.purgeExpired();
        assertThat((Map<?, ?>) ReflectionTestUtils.getField(store, "sessions")).isEmpty();
    }

    @Test
    void rejectsUnknownMalformedAndRestartedSessions() {
        TokenStore store = new TokenStore(1800, Clock.systemUTC());
        assertThat(store.find(null)).isEmpty();
        assertThat(store.find(" ")).isEmpty();
        assertThat(store.find("a".repeat(43))).isEmpty();
        assertThat(store.find("a".repeat(10_000))).isEmpty();
        var token = store.issue(user, LocalDateTime.MIN);
        assertThat(new TokenStore(1800, Clock.systemUTC()).find(token.value())).isEmpty();
    }

    @Test
    void refusesInvalidTtl() {
        assertThatIllegalArgumentException().isThrownBy(() -> new TokenStore(0, Clock.systemUTC()));
    }

    @Test
    void credentialObjectsCannotAccidentallyLogSecrets() {
        TokenStore store = new TokenStore(1800, Clock.systemUTC());
        var token = store.issue(user, LocalDateTime.MIN);
        assertThat(token.toString()).doesNotContain(token.value());
        assertThat(new LoginRequest("test", "secret-for-test").toString()).doesNotContain("secret-for-test");
        assertThat(new LoginResponse(token.value(), "Bearer", 1800, user).toString()).doesNotContain(token.value());
    }

    static class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-11-16T00:00:00Z");
        void advance(Duration duration) { now = now.plus(duration); }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }
}
