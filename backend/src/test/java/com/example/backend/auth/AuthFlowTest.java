package com.example.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.json.JsonMapper;
import com.example.backend.security.TokenStore;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(AuthFlowTest.Fixtures.class)
@ExtendWith(OutputCaptureExtension.class)
class AuthFlowTest {
    private static final String PASS = "Only-for-automated-tests-1!";
    @Autowired MockMvc mvc;
    @Autowired JsonMapper mapper;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired MutableClock clock;
    @Autowired TokenStore tokens;

    @BeforeEach
    void seedIsolatedTestData() {
        clock.advance(Duration.ofDays(1));
        tokens.purgeExpired();
        jdbc.execute("CREATE TABLE IF NOT EXISTS apartments (id BIGINT PRIMARY KEY, code VARCHAR(32), area_m2 DECIMAL(8,2))");
        jdbc.execute("CREATE TABLE IF NOT EXISTS residents (id BIGINT PRIMARY KEY, apartment_id BIGINT, full_name VARCHAR(120))");
        jdbc.update("DELETE FROM residents");
        jdbc.update("DELETE FROM apartments");
        jdbc.update("DELETE FROM app_users");
        jdbc.update("INSERT INTO apartments(id, code, area_m2) VALUES (101, 'A101', 70), (102, 'A102', 65)");
        jdbc.update("INSERT INTO residents(id, apartment_id, full_name) VALUES (1001,101,'Test resident 1'),(1002,101,'Test resident 2')");
        String hash = passwords.encode(PASS);
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES (1,'bql_test',?,'BQL'),(2,'kt_test',?,'ACCOUNTANT')", hash, hash);
    }

    @Test
    void ac011BqlLoginAndAc012AccountantLogin() throws Exception {
        for (String username : List.of("bql_test", "kt_test")) {
            mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                    .content(body(username, PASS)))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(cookie().doesNotExist("JSESSIONID"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(1800))
                .andExpect(jsonPath("$.accessToken").isString())
                .andExpect(jsonPath("$.user.username").value(username))
                .andExpect(jsonPath("$.user.role").value(username.equals("bql_test") ? "BQL" : "ACCOUNTANT"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
        }
    }

    @Test
    void ac013WrongPasswordAndUnknownUsernameHaveIdenticalResponses() throws Exception {
        MvcResult wrong = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body("bql_test", "incorrect")))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.accessToken").doesNotExist()).andReturn();
        MvcResult unknown = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body("missing_test", PASS))).andExpect(status().isUnauthorized()).andReturn();
        assertThat(unknown.getResponse().getContentAsString()).isEqualTo(wrong.getResponse().getContentAsString());
        assertThat(unknown.getRequest().getSession(false)).isNull();
        assertThat(wrong.getRequest().getSession(false)).isNull();
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"password\":\"x\"}", "{\"username\":\"\",\"password\":\"x\"}",
            "{\"username\":\"   \",\"password\":\"x\"}", "{\"username\":null,\"password\":\"x\"}"})
    void ac014MissingOrBlankUsername(String input) throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(input))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
            .andExpect(jsonPath("$.field").value("username")).andExpect(jsonPath("$.accessToken").doesNotExist());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"username\":\"bql_test\"}", "{\"username\":\"bql_test\",\"password\":\"\"}",
            "{\"username\":\"bql_test\",\"password\":\"  \"}",
            "{\"username\":\"bql_test\",\"password\":null}"})
    void ac014MissingOrBlankPassword(String input) throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(input))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("password"))
            .andExpect(jsonPath("$.accessToken").doesNotExist());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "null", "[]", "{", "{\"username\":\"bql_test\",\"password\":123}",
            "{\"username\":true,\"password\":\"x\"}", "{\"username\":{},\"password\":\"x\"}",
            "{\"username\":\"bql_test\",\"password\":\"x\",\"role\":\"BQL\"}",
            "{\"username\":\"bql_test\",\"username\":\"kt_test\",\"password\":\"x\"}",
            "{\"username\":\"bql_test\",\"password\":\"x\"} {}"})
    void rejectsInvalidJsonTypesAndUnknownProperties(String input) throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(input))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
            .andExpect(header().string("Cache-Control", "no-store"));
    }

    @Test
    void trimsUsernameButNeverPassword() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body("  bql_test  ", PASS))).andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("bql_test"));
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body("bql_test", " " + PASS + " "))).andExpect(status().isUnauthorized());
    }

    @Test
    void enforcesCaseSensitiveUsernameAndMaximumLength() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body("BQL_TEST", PASS))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body("a".repeat(65), PASS))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("username"));
    }

    @Test
    void doesNotAuthenticateUnsupportedDatabaseRolesOrMalformedHashes() throws Exception {
        jdbc.update("UPDATE app_users SET role_code='ADMIN' WHERE id=1");
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(body("bql_test", PASS)))
                .andExpect(status().isUnauthorized());
        jdbc.update("UPDATE app_users SET password_hash='bad-hash' WHERE id=2");
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(body("kt_test", PASS)))
                .andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/apartments", "/api/v1/apartments?code=A101", "/api/v1/apartments/101",
            "/api/v1/apartments/101/residents", "/api/test/apartments", "/api/test/apartments/101"})
    void ac021AllReadPathsIncludingLegacyApiRequireAuthentication(String path) throws Exception {
        mvc.perform(get(path)).andExpect(status().isUnauthorized())
            .andExpect(header().string("WWW-Authenticate", "Bearer"))
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
            .andExpect(jsonPath("$.field").doesNotExist());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Bearer invented-token", "Basic dGVzdDp0ZXN0", "Bearer", "Bearer ", "Bearer a,b"})
    void invalidAuthorizationCannotReadData(String header) throws Exception {
        mvc.perform(get("/api/test/apartments").header("Authorization", header))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void ignoresCookiesAndQueryTokensAndRejectsDuplicateAuthorizationHeaders() throws Exception {
        String token = login("bql_test");
        mvc.perform(get("/api/test/apartments").cookie(new Cookie("accessToken", token))
                .param("accessToken", token)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/test/apartments").header("Authorization", "Bearer " + token, "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void ac023BothRolesCanReadButAuthenticationDoesNotPersistToTheNextRequest() throws Exception {
        for (String user : List.of("bql_test", "kt_test")) {
            mvc.perform(get("/api/test/apartments").header("Authorization", "Bearer " + login(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].code").value("A101"));
        }
        mvc.perform(get("/api/test/apartments")).andExpect(status().isUnauthorized());
    }

    @Test
    void expiredTokensAreRejectedByTheHttpFilter() throws Exception {
        String token = login("bql_test");
        clock.advance(Duration.ofSeconds(1800));
        mvc.perform(get("/api/test/apartments").header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    void logoutWithoutTokenReturnsUnauthorizedAndPreservesExistingSession() throws Exception {
        String active = "Bearer " + login("kt_test");

        mvc.perform(post("/api/v1/auth/logout"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                .andExpect(jsonPath("$.field").doesNotExist());

        mvc.perform(get("/api/v1/apartments").header("Authorization", active)).andExpect(status().isOk());
    }

    @Test
    void logoutRevokesOnlyTheCurrentToken() throws Exception {
        String first = "Bearer " + login("bql_test");
        String other = "Bearer " + login("bql_test");
        mvc.perform(post("/api/v1/auth/logout").header("Authorization", first))
                .andExpect(status().isNoContent()).andExpect(header().string("Cache-Control", "no-store"));
        mvc.perform(get("/api/v1/apartments").header("Authorization", first)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/apartments").header("Authorization", other)).andExpect(status().isOk());
    }

    @Test
    void accountChangesInvalidateSessionsEvenAfterReactivation() throws Exception {
        String token = "Bearer " + login("bql_test");
        jdbc.update("UPDATE app_users SET active=FALSE WHERE id=1");
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(body("bql_test", PASS)))
                .andExpect(status().isUnauthorized());
        jdbc.update("UPDATE app_users SET active=TRUE WHERE id=1");
        mvc.perform(get("/api/v1/apartments").header("Authorization", token)).andExpect(status().isUnauthorized());
        String fresh = "Bearer " + login("bql_test");
        jdbc.update("UPDATE app_users SET role_code='ACCOUNTANT' WHERE id=1");
        mvc.perform(get("/api/v1/apartments").header("Authorization", fresh)).andExpect(status().isUnauthorized());
    }

    @Test
    void excessivePasswordLengthIsRejectedBeforeAuthentication() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(body("bql_test", "đ".repeat(37))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("password"));
    }

    @Test
    void ac022UnauthenticatedWritesAreBlockedBeforeBodyParsing() throws Exception {
        mvc.perform(patch("/api/v1/apartments/101").contentType(MediaType.APPLICATION_JSON).content("{"))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/apartments").contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isUnauthorized());
        assertThat(area()).isEqualTo(70.0);
    }

    @Test
    void ac024AccountantWriteIsForbiddenAndApartmentAndResidentsRemainUnchanged() throws Exception {
        String token = login("kt_test");
        var residents = jdbc.queryForList("SELECT * FROM residents ORDER BY id");
        mvc.perform(patch("/api/v1/apartments/101").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"areaM2\":71.5}"))
            .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        assertThat(area()).isEqualTo(70.0);
        assertThat(jdbc.queryForList("SELECT * FROM residents ORDER BY id")).isEqualTo(residents);
        mvc.perform(patch("/api/v1/apartments/999").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{"))
            .andExpect(status().isForbidden());
    }

    @Test
    void ac023BqlCanUpdateTheApartment() throws Exception {
        mvc.perform(patch("/api/v1/apartments/101").header("Authorization", "Bearer " + login("bql_test"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"areaM2\":71.5,\"version\":0}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.areaM2").value(71.5))
            .andExpect(jsonPath("$.version").value(1));
        assertThat(area()).isEqualTo(71.5);
    }

    @Test
    void checksPermissionBeforeLookingUpData() throws Exception {
        mvc.perform(patch("/api/v1/apartments/999").header("Authorization", "Bearer " + login("bql_test"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"areaM2\":71.5,\"version\":0}"))
            .andExpect(status().isNotFound());
    }

    @Test
    void accountantCannotWriteResidentsOrCreateApartments() throws Exception {
        String token = login("kt_test");
        for (String path : List.of("/api/v1/apartments", "/api/v1/apartments/101/residents")) {
            mvc.perform(post(path).header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        }
        mvc.perform(patch("/api/v1/apartments/101/residents/1001").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isForbidden());
    }

    @Test
    void allowsCorsPreflightForFrontendAndIncludesAuthChallengeOnCrossOrigin401() throws Exception {
        mvc.perform(options("/api/v1/auth/login").header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "Content-Type,Authorization"))
            .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(get("/api/test/apartments").header("Origin", "http://localhost:5173"))
            .andExpect(status().isUnauthorized())
            .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(get("/api/test/apartments").header("Origin", "http://127.0.0.1:5173")
                .header("Authorization", "Bearer " + login("bql_test")))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "http://127.0.0.1:5173"));
        mvc.perform(options("/api/v1/auth/login").header("Origin", "https://untrusted.invalid")
                .header("Access-Control-Request-Method", "POST")).andExpect(status().isForbidden());
    }

    @Test
    void deniesUnlistedEndpointsEvenForBql() throws Exception {
        mvc.perform(get("/api/v1/admin").header("Authorization", "Bearer " + login("bql_test")))
            .andExpect(status().isForbidden());
    }

    @Test
    void jsonErrorsAndLogsDoNotExposeSecrets(CapturedOutput output) throws Exception {
        String token = login("bql_test");
        mvc.perform(get("/api/v1/apartments/failure").header("Authorization", "Bearer " + token))
            .andExpect(status().isInternalServerError())
            .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("sensitive-internal-marker"))))
            .andExpect(header().string("Cache-Control", "no-store"));
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.TEXT_PLAIN).content(PASS))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        assertThat(output.getAll()).doesNotContain(PASS, token, "sensitive-internal-marker");
    }

    private String body(String username, String password) {
        return mapper.writeValueAsString(Map.of("username", username, "password", password));
    }

    private String login(String username) throws Exception {
        String json = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body(username, PASS))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return mapper.readTree(json).get("accessToken").asString();
    }

    private double area() { return jdbc.queryForObject("SELECT area_m2 FROM apartments WHERE id=101", Double.class); }

    @TestConfiguration(proxyBeanMethods = false)
    static class Fixtures {
        @Bean @Primary PasswordEncoder fastTestPasswords() { return new BCryptPasswordEncoder(4); }
        @Bean @Primary MutableClock testClock() { return new MutableClock(); }
        @Bean FailureProbe failureProbe() { return new FailureProbe(); }
    }

    @RestController
    static class FailureProbe {
        @GetMapping("/api/v1/apartments/failure")
        void failure() { throw new IllegalStateException("sensitive-internal-marker"); }
    }

    static class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-11-16T00:00:00Z");
        void advance(Duration duration) { now = now.plus(duration); }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }
}
