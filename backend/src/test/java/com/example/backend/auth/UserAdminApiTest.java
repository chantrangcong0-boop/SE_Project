package com.example.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import com.example.backend.security.TokenStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ht306-admin;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class UserAdminApiTest {
    @Autowired MockMvc mvc;
    @MockitoSpyBean UserAdminController controller;
    @Autowired JdbcTemplate jdbc;
    @Autowired JsonMapper mapper;
    @Autowired PasswordEncoder passwords;
    @Autowired AppUserRepository users;
    @Autowired TokenStore tokens;
    private String seedPassword;
    private String manager;

    @BeforeEach
    void seed() {
        jdbc.update("DELETE FROM app_users");
        jdbc.execute("ALTER TABLE app_users ALTER COLUMN id RESTART WITH 100");
        tokens.revokeAllForUser(1);
        tokens.revokeAllForUser(2);
        tokens.revokeAllForUser(3);
        seedPassword = UUID.randomUUID().toString();
        String hash = passwords.encode(seedPassword);
        jdbc.update("""
                INSERT INTO app_users(id,username,password_hash,role_code)
                VALUES (1,'admin_test',?,'BQL'),(2,'accountant_test',?,'ACCOUNTANT')
                """, hash, hash);
        manager = token(1);
    }

    @ParameterizedTest
    @ValueSource(strings = {"BQL", "ACCOUNTANT"})
    void createsBothRolesWithoutLeakingCredentials(String role, CapturedOutput output) throws Exception {
        String password = UUID.randomUUID().toString();
        var result = mvc.perform(post("/api/v1/users").header("Authorization", manager)
                .contentType(MediaType.APPLICATION_JSON).content(json(Map.of(
                        "username", "new_account", "role", role, "password", password))))
                .andExpect(status().isCreated()).andExpect(header().exists("Location"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.username").value("new_account"))
                .andExpect(jsonPath("$.role").value(role)).andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.password").doesNotExist()).andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();
        var created = users.findByUsername("new_account").orElseThrow();
        assertThat(created.getPasswordHash()).isNotEqualTo(password);
        assertThat(passwords.matches(password, created.getPasswordHash())).isTrue();
        assertThat(mapper.readTree(result.getResponse().getContentAsString()).size()).isEqualTo(4);
        login("new_account", password).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users").header("Authorization", manager))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].password").doesNotExist())
                .andExpect(jsonPath("$[0].passwordHash").doesNotExist());
        assertThat(output.getAll()).doesNotContain(password, created.getPasswordHash());
    }

    @Test
    void duplicateUsernamePreservesTheExistingUser() throws Exception {
        var before = snapshot();
        mvc.perform(post("/api/v1/users").header("Authorization", manager).contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("username", "admin_test", "role", "ACCOUNTANT", "password", UUID.randomUUID().toString()))))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_USERNAME"));
        assertThat(snapshot()).isEqualTo(before);
    }

    @Test
    void lockingRevokesEverySessionAndUnlockingDoesNotResurrectThem() throws Exception {
        String first = token(2);
        String second = token(2);
        setActive(2, false).andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        for (String bearer : List.of(first, second)) {
            assertThat(tokens.find(bearer.substring(7))).isEmpty();
            mvc.perform(get("/api/v1/apartments").header("Authorization", bearer)).andExpect(status().isUnauthorized());
        }
        login("accountant_test", seedPassword).andExpect(status().isUnauthorized());
        setActive(2, true).andExpect(status().isOk());
        for (String bearer : List.of(first, second)) {
            mvc.perform(get("/api/v1/apartments").header("Authorization", bearer)).andExpect(status().isUnauthorized());
        }
        login("accountant_test", seedPassword).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users").header("Authorization", manager)).andExpect(status().isOk());
    }

    @Test
    void concurrentCrossLocksLeaveOneActiveManagerAndOneValidSession() throws Exception {
        var hash = users.findById(1L).orElseThrow().getPasswordHash();
        jdbc.update("""
                INSERT INTO app_users(id,username,password_hash,role_code,active)
                VALUES (3,'second_manager',?,'BQL',true),(4,'inactive_manager',?,'BQL',false)
                """, hash, hash);
        String second = token(3);

        // Both requests must pass the real authentication filter before either can revoke a session.
        var authenticated = new CyclicBarrier(2);
        doAnswer(invocation -> {
            authenticated.await(10, TimeUnit.SECONDS);
            return invocation.callRealMethod();
        }).when(controller).changeActive(any(), any(), any());

        try (var executor = Executors.newFixedThreadPool(2)) {
            var firstRequest = executor.submit(() -> setActive(manager, 3, false));
            var secondRequest = executor.submit(() -> setActive(second, 1, false));
            var first = firstRequest.get(15, TimeUnit.SECONDS);
            var other = secondRequest.get(15, TimeUnit.SECONDS);
            boolean firstWon = first.andReturn().getResponse().getStatus() == 200;
            (firstWon ? first : other).andExpect(status().isOk())
                    .andExpect(jsonPath("$.active").value(false));
            (firstWon ? other : first).andExpect(status().isConflict())
                    .andExpect(jsonPath("$.code").value("LAST_ACTIVE_BQL"))
                    .andExpect(jsonPath("$.field").value("active"));

            assertThat(jdbc.queryForList("SELECT id FROM app_users WHERE role_code='BQL' AND active", Long.class))
                    .containsExactly(firstWon ? 1L : 3L);
            mvc.perform(get("/api/v1/users").header("Authorization", firstWon ? manager : second))
                    .andExpect(status().isOk());
            mvc.perform(get("/api/v1/users").header("Authorization", firstWon ? second : manager))
                    .andExpect(status().isUnauthorized());
        }
    }

    @Test
    void lockingAnAlreadyInactiveManagerIsIdempotentWithOneActiveManagerLeft() throws Exception {
        jdbc.update("UPDATE app_users SET role_code='BQL', active=false WHERE id=2");
        var before = snapshot();
        setActive(2, false).andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        assertThat(snapshot()).isEqualTo(before);
        setActive(2, true).andExpect(status().isOk()).andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void passwordResetRevokesOldSessionsAndDoesNotUnlockAnAccount() throws Exception {
        String oldToken = token(2);
        String replacement = UUID.randomUUID().toString();
        reset(2, replacement).andExpect(status().isOk()).andExpect(jsonPath("$.active").value(true));
        assertThat(tokens.find(oldToken.substring(7))).isEmpty();
        login("accountant_test", seedPassword).andExpect(status().isUnauthorized());
        login("accountant_test", replacement).andExpect(status().isOk());
        setActive(2, false).andExpect(status().isOk());
        String lockedPassword = UUID.randomUUID().toString();
        reset(2, lockedPassword).andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        login("accountant_test", lockedPassword).andExpect(status().isUnauthorized());
        setActive(2, true).andExpect(status().isOk());
        login("accountant_test", replacement).andExpect(status().isUnauthorized());
        login("accountant_test", lockedPassword).andExpect(status().isOk());
    }

    @Test
    void cannotLockSelfAndAnIdempotentUnlockKeepsTheCurrentSession() throws Exception {
        var before = snapshot();
        setActive(1, false).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SELF_LOCK_FORBIDDEN"));
        assertThat(snapshot()).isEqualTo(before);
        setActive(1, true).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users").header("Authorization", manager)).andExpect(status().isOk());
    }

    @Test
    void canResetOwnPasswordButMustLoginAgain() throws Exception {
        String next = UUID.randomUUID().toString();
        reset(1, next).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users").header("Authorization", manager)).andExpect(status().isUnauthorized());
        login("admin_test", next).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "null", "[]", "{\"username\":123}",
            "{\"username\":\"bad name\",\"role\":\"ACCOUNTANT\",\"password\":null}",
            "{\"username\":\"x\",\"role\":\"ADMIN\",\"password\":null}",
            "{\"username\":\"x\",\"role\":\"ACCOUNTANT\",\"password\":\"short\"}",
            "{\"username\":\"x\",\"role\":\"ACCOUNTANT\",\"active\":true}",
            "{\"username\":\"x\",\"username\":\"y\"}"})
    void invalidCreateLeavesUsersUnchanged(String body) throws Exception {
        var before = snapshot();
        mvc.perform(post("/api/v1/users").header("Authorization", manager).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        assertThat(snapshot()).isEqualTo(before);
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"active\":null}", "{\"active\":\"false\"}", "{\"active\":0}",
            "{\"active\":false,\"role\":\"BQL\"}"})
    void invalidStatusLeavesUsersUnchanged(String body) throws Exception {
        var before = snapshot();
        mvc.perform(patch("/api/v1/users/2").header("Authorization", manager).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        assertThat(snapshot()).isEqualTo(before);
    }

    @Test
    void validatesPasswordBytesAndLeavesAccountsAndTokensUntouchedAfterFailure() throws Exception {
        var before = snapshot();
        String currentToken = token(2);
        for (String input : List.of("", "short", "a".repeat(73), "ấ".repeat(25))) {
            reset(2, input).andExpect(status().isBadRequest());
        }
        assertThat(snapshot()).isEqualTo(before);
        assertThat(tokens.find(currentToken.substring(7))).isPresent();
        mvc.perform(get("/api/v1/apartments").header("Authorization", currentToken)).andExpect(status().isOk());
    }

    @Test
    void missingAndInvalidIdsAreExplicitAndDoNotWrite() throws Exception {
        var before = snapshot();
        setActive(99999, false).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));
        reset(99999, UUID.randomUUID().toString()).andExpect(status().isNotFound());
        for (String id : List.of("0", "-1", "abc", "999999999999999999999999")) {
            mvc.perform(patch("/api/v1/users/" + id).header("Authorization", manager)
                    .contentType(MediaType.APPLICATION_JSON).content("{\"active\":false}"))
                    .andExpect(status().isBadRequest());
        }
        assertThat(snapshot()).isEqualTo(before);
    }

    @Test
    void unsupportedAccountOperationsRemainDenied() throws Exception {
        var before = snapshot();
        mvc.perform(delete("/api/v1/users/2").header("Authorization", manager)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/users/2").header("Authorization", manager)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/users/2/role").header("Authorization", manager)
                .contentType(MediaType.APPLICATION_JSON).content("{}")) .andExpect(status().isForbidden());
        assertThat(snapshot()).isEqualTo(before);
    }

    private List<Map<String, Object>> snapshot() { return jdbc.queryForList("SELECT * FROM app_users ORDER BY id"); }
    private String json(Object input) { return mapper.writeValueAsString(input); }
    private String token(long id) {
        var user = users.findById(id).orElseThrow();
        return "Bearer " + tokens.issue(new UserDto(id, user.getUsername(), user.getRoleCode()), user.getSessionChangedAt()).value();
    }
    private ResultActions login(String username, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("username", username, "password", password))));
    }
    private ResultActions setActive(long id, boolean active) throws Exception {
        return setActive(manager, id, active);
    }
    private ResultActions setActive(String bearer, long id, boolean active) throws Exception {
        return mvc.perform(patch("/api/v1/users/" + id).header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("active", active))));
    }
    private ResultActions reset(long id, String password) throws Exception {
        return mvc.perform(post("/api/v1/users/" + id + "/password").header("Authorization", manager).contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("password", password))));
    }
}
