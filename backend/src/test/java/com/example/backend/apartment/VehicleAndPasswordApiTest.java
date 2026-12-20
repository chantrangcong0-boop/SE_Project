package com.example.backend.apartment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import static org.junit.jupiter.api.Assertions.assertFalse;
import javax.sql.DataSource;
import com.example.backend.auth.AppUserRepository;
import com.example.backend.auth.UserDto;
import com.example.backend.security.TokenStore;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

/** HT3.14: phương tiện theo căn hộ và tự đổi mật khẩu. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ht314-vehicles;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class VehicleAndPasswordApiTest {
    private static final String OLD_PASSWORD = UUID.randomUUID().toString();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;
    @Autowired AppUserRepository users;
    @Autowired TokenStore tokens;
    @Autowired PasswordEncoder passwords;
    @Autowired JsonMapper mapper;
    @Autowired ResidentEventLog events;

    @BeforeAll
    void migrate() {
        new ResourceDatabasePopulator(
                new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new FileSystemResource(Path.of("..", "database", "12_ht3_bluemoon_tables.sql")),
                new ClassPathResource("h2/v2-vehicle-plate-key.sql"))
                .execute(dataSource);
    }

    @BeforeEach
    void seed() {
        jdbc.update("DELETE FROM vehicles");
        jdbc.update("DELETE FROM apartments");
        jdbc.update("DELETE FROM app_users");
        tokens.revokeAllForUser(1);
        tokens.revokeAllForUser(2);
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES (1,'veh_bql',?,'BQL'),(2,'veh_kt',?,'ACCOUNTANT')",
                passwords.encode(OLD_PASSWORD), passwords.encode(OLD_PASSWORD));
        jdbc.update("INSERT INTO apartments(id,code,area_m2) VALUES (101,'A101',70),(102,'A102',60)");
    }

    @Test
    void registerListAndRemoveVehicle() throws Exception {
        long id = idOf(write(post("/api/v1/apartments/101/vehicles"),
                "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29x1 12345\",\"registeredOn\":\"2026-12-01\"}", 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.plateNumber").value("29X1-12345"))
                .andExpect(jsonPath("$.status").value("ACTIVE")));
        write(post("/api/v1/apartments/102/vehicles"), "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29X1-12345\"}", 1)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PLATE_EXISTS"));
        write(post("/api/v1/apartments/101/vehicles"), "{\"vehicleType\":\"BICYCLE\"}", 1).andExpect(status().isCreated());
        mvc.perform(get("/api/v1/apartments/101/vehicles").header("Authorization", bearer(2)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2));
        write(post("/api/v1/vehicles/" + id + "/remove"), "{\"removedOn\":\"2026-11-30\"}", 1)
                .andExpect(status().isBadRequest());
        write(post("/api/v1/vehicles/" + id + "/remove"), "{\"removedOn\":\"2026-12-10\"}", 1)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REMOVED"));
        write(post("/api/v1/vehicles/" + id + "/remove"), "{\"removedOn\":\"2026-12-11\"}", 1)
                .andExpect(status().isConflict());
        write(post("/api/v1/apartments/102/vehicles"), "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29X1-12345\"}", 1)
                .andExpect(status().isCreated());
    }

    @Test
    void validatesVehicleInputAndRole() throws Exception {
        write(post("/api/v1/apartments/101/vehicles"), "{\"vehicleType\":\"TRUCK\",\"plateNumber\":\"29X1-12345\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("vehicleType"));
        write(post("/api/v1/apartments/101/vehicles"), "{\"vehicleType\":\"CAR\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("plateNumber"));
        write(post("/api/v1/apartments/101/vehicles"), "{\"vehicleType\":\"CAR\",\"plateNumber\":\"ABC\"}", 1)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("plateNumber"));
        // E-04 / CX-7-03: phần số không được chỉ chứa dấu chấm.
        write(post("/api/v1/apartments/101/vehicles"),
                "{\"vehicleType\":\"CAR\",\"plateNumber\":\"30K-.....\"}", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.field").value("plateNumber"));

        write(post("/api/v1/apartments/101/vehicles"),
                "{\"vehicleType\":\"CAR\",\"plateNumber\":\"30K-....\"}", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("plateNumber"));

        write(post("/api/v1/apartments/101/vehicles"),
                "{\"vehicleType\":\"CAR\",\"plateNumber\":\"30K-..1..\"}", 1)
                .andExpect(status().isCreated());
        write(post("/api/v1/apartments/101/vehicles"), "{\"vehicleType\":\"CAR\",\"plateNumber\":\"30K-123.45\"}", 2)
                .andExpect(status().isForbidden());
        write(post("/api/v1/apartments/999/vehicles"), "{\"vehicleType\":\"CAR\",\"plateNumber\":\"30K-123.45\"}", 1)
                .andExpect(status().isNotFound());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM vehicles", Integer.class));
    }

    @Test
    void rejectsFutureVehicleDatesWithoutChangingDataAndAcceptsToday() throws Exception {
        LocalDate today = events.today();
        LocalDate tomorrow = today.plusDays(1);
        String futureRegistration = mapper.writeValueAsString(Map.of(
                "vehicleType", "MOTORBIKE", "plateNumber", "29X1-12345", "registeredOn", tomorrow));
        write(post("/api/v1/apartments/101/vehicles"), futureRegistration, 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.field").value("registeredOn"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM vehicles", Integer.class));

        String currentRegistration = mapper.writeValueAsString(Map.of(
                "vehicleType", "MOTORBIKE", "plateNumber", "29X1-12345", "registeredOn", today));
        long id = idOf(write(post("/api/v1/apartments/101/vehicles"), currentRegistration, 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.registeredOn").value(today.toString())));

        write(post("/api/v1/vehicles/" + id + "/remove"),
                mapper.writeValueAsString(Map.of("removedOn", tomorrow)), 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.field").value("removedOn"));
        assertEquals("ACTIVE", jdbc.queryForObject("SELECT status FROM vehicles WHERE id = ?", String.class, id));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM vehicles WHERE id = ? AND removed_on IS NOT NULL",
                Integer.class, id));
        write(post("/api/v1/apartments/102/vehicles"), currentRegistration, 1)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PLATE_EXISTS"));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM vehicles", Integer.class));

        write(post("/api/v1/vehicles/" + id + "/remove"),
                mapper.writeValueAsString(Map.of("removedOn", today)), 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.removedOn").value(today.toString()));
        assertEquals("REMOVED", jdbc.queryForObject("SELECT status FROM vehicles WHERE id = ?", String.class, id));
    }

    @Test
    void canonicalPlateKeyRejectsEquivalentFormsButAllowsDifferentPlatesAndBicycles() throws Exception {
        LocalDate today = events.today();
        long originalId = idOf(write(post("/api/v1/apartments/101/vehicles"),
                "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29a-123.45\"}", 1)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.plateNumber").value("29A-123.45")));
        write(post("/api/v1/apartments/102/vehicles"),
                "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29A12345\"}", 1)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PLATE_EXISTS"));
        write(post("/api/v1/apartments/102/vehicles"),
                "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29A12346\"}", 1)
                .andExpect(status().isCreated());
        write(post("/api/v1/apartments/101/vehicles"), "{\"vehicleType\":\"BICYCLE\"}", 1)
                .andExpect(status().isCreated()).andExpect(jsonPath("$.plateNumber").isEmpty());
        write(post("/api/v1/apartments/101/vehicles"), "{\"vehicleType\":\"BICYCLE\"}", 1)
                .andExpect(status().isCreated()).andExpect(jsonPath("$.plateNumber").isEmpty());

        write(post("/api/v1/vehicles/" + originalId + "/remove"),
                mapper.writeValueAsString(Map.of("removedOn", today)), 1).andExpect(status().isOk());
        write(post("/api/v1/apartments/102/vehicles"),
                "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29A12345\"}", 1)
                .andExpect(status().isCreated());

        assertEquals("29A-123.45", jdbc.queryForObject(
                "SELECT plate_number FROM vehicles WHERE id = ?", String.class, originalId));
        assertEquals("REMOVED", jdbc.queryForObject(
                "SELECT status FROM vehicles WHERE id = ?", String.class, originalId));
        assertEquals(5, jdbc.queryForObject("SELECT COUNT(*) FROM vehicles", Integer.class));
    }

    @Test
    void concurrentEquivalentRegistrationsCreateOnlyOneVehicle() throws Exception {
        String authorization = bearer(1);
        var ready = new java.util.concurrent.CountDownLatch(2);
        var start = new java.util.concurrent.CountDownLatch(1);
        try (var executor = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> registerConcurrently(
                    authorization, "29A-123.45", ready, start));
            var second = executor.submit(() -> registerConcurrently(
                    authorization, "29a12345", ready, start));
            assertTrue(ready.await(10, java.util.concurrent.TimeUnit.SECONDS));
            start.countDown();
            var responses = java.util.List.of(
                    first.get(20, java.util.concurrent.TimeUnit.SECONDS),
                    second.get(20, java.util.concurrent.TimeUnit.SECONDS));
            assertEquals(1, responses.stream().filter(response -> response.status() == 201).count());
            assertEquals(1, responses.stream().filter(response -> response.status() == 409
                    && response.body().contains("PLATE_EXISTS")).count());
        }
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM vehicles", Integer.class));
    }

    @ParameterizedTest
    @ValueSource(longs = {1, 2})
    void userChangesOwnPasswordAndOldSessionsEnd(long userId) throws Exception {
        String username = userId == 1 ? "veh_bql" : "veh_kt";
        String auth = bearer(userId);
        String secondAuth = bearer(userId);
        String wrong = mapper.writeValueAsString(Map.of("currentPassword", "wrong-password-123", "newPassword", "New-password-2026"));
        mvc.perform(post("/api/v1/auth/password").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(wrong))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("currentPassword"));
        String shortPassword = mapper.writeValueAsString(Map.of("currentPassword", OLD_PASSWORD, "newPassword", "short"));
        mvc.perform(post("/api/v1/auth/password").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(shortPassword))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("password"));
        String body = mapper.writeValueAsString(Map.of("currentPassword", OLD_PASSWORD, "newPassword", "New-password-2026"));
        mvc.perform(post("/api/v1/auth/password").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/apartments").header("Authorization", auth)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/apartments").header("Authorization", secondAuth)).andExpect(status().isUnauthorized());
        login(username, OLD_PASSWORD).andExpect(status().isUnauthorized());
        login(username, "New-password-2026").andExpect(status().isOk());
        mvc.perform(post("/api/v1/auth/password").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void invalidPasswordChangesPreserveAccountAndSessions() throws Exception {
        String auth = bearer(1);
        String beforeHash = users.findById(1L).orElseThrow().getPasswordHash();
        var beforeVersion = users.findById(1L).orElseThrow().getSessionChangedAt();
        for (String newPassword : java.util.List.of(OLD_PASSWORD, "short", "á".repeat(37))) {
            String body = mapper.writeValueAsString(Map.of("currentPassword", OLD_PASSWORD, "newPassword", newPassword));
            mvc.perform(post("/api/v1/auth/password").header("Authorization", auth)
                    .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isBadRequest());
            assertEquals(beforeHash, users.findById(1L).orElseThrow().getPasswordHash());
            assertEquals(beforeVersion, users.findById(1L).orElseThrow().getSessionChangedAt());
            mvc.perform(get("/api/v1/apartments").header("Authorization", auth)).andExpect(status().isOk());
        }
        String body = mapper.writeValueAsString(Map.of("currentPassword", OLD_PASSWORD, "newPassword", UUID.randomUUID().toString(), "userId", 2));
        mvc.perform(post("/api/v1/auth/password").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isBadRequest());
        assertEquals(beforeHash, users.findById(1L).orElseThrow().getPasswordHash());
        String representation = new com.example.backend.auth.AuthController.ChangePassword(OLD_PASSWORD, "private-new-value").toString();
        assertFalse(representation.contains(OLD_PASSWORD));
        assertFalse(representation.contains("private-new-value"));
    }

    private ResultActions login(String username, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(Map.of("username", username, "password", password))));
    }

    private ConcurrentResponse registerConcurrently(String authorization, String plate,
            java.util.concurrent.CountDownLatch ready, java.util.concurrent.CountDownLatch start) throws Exception {
        ready.countDown();
        if (!start.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
            throw new IllegalStateException("Concurrent vehicle requests did not start in time.");
        }
        var response = mvc.perform(post("/api/v1/apartments/101/vehicles")
                .header("Authorization", authorization).contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(Map.of("vehicleType", "MOTORBIKE", "plateNumber", plate))))
                .andReturn().getResponse();
        return new ConcurrentResponse(response.getStatus(), response.getContentAsString());
    }

    private ResultActions write(MockHttpServletRequestBuilder request, String body, long userId) throws Exception {
        return mvc.perform(request.header("Authorization", bearer(userId))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private long idOf(ResultActions result) throws Exception {
        return mapper.readTree(result.andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private String bearer(long id) {
        var user = users.findById(id).orElseThrow();
        return "Bearer " + tokens.issue(new UserDto(id, user.getUsername(), user.getRoleCode()),
                user.getSessionChangedAt()).value();
    }

    private record ConcurrentResponse(int status, String body) { }
}
