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
    void ninthSessionEvictsOnlyTheOldestSessionOfThatUser() {
        TokenStore store = new TokenStore(1800, new MutableClock());
        var other = store.issue(new UserDto(2, "kt_test", "ACCOUNTANT"), LocalDateTime.MIN);
        String[] tokens = new String[8];
        for (int i = 0; i < tokens.length; i++) {
            tokens[i] = store.issue(user, LocalDateTime.MIN).value();
        }
        assertThat(store.find(tokens[0])).isPresent();

        var ninth = store.issue(user, LocalDateTime.MIN);
        assertOnlyOldestReplaced(store, tokens, ninth);
        assertThat(store.find(other.value())).isPresent();
    }

    @Test
    void exceedingTenThousandSessionsEvictsOnlyTheOldestAcrossUsers() {
        TokenStore store = new TokenStore(1800, new MutableClock());
        String[] tokens = new String[10_000];
        // One session per account so the per-user limit cannot trigger eviction.
        for (int id = 1; id <= tokens.length; id++) {
            var owner = new UserDto(id, "user_" + id, "BQL");
            tokens[id - 1] = store.issue(owner, LocalDateTime.MIN).value();
        }
        assertThat(store.find(tokens[0])).isPresent();

        var next = store.issue(new UserDto(10_001, "kt_test", "ACCOUNTANT"), LocalDateTime.MIN);
        assertOnlyOldestReplaced(store, tokens, next);
    }

    private static void assertOnlyOldestReplaced(TokenStore store, String[] previous, TokenStore.IssuedToken newest) {
        assertThat(store.find(previous[0])).isEmpty();
        for (int i = 1; i < previous.length; i++) {
            assertThat(store.find(previous[i])).as("session %d", i + 1).isPresent();
        }
        assertThat(store.find(newest.value())).isPresent();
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
