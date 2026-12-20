package com.example.backend.apartment;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.nio.file.Path;
import java.util.Map;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import tools.jackson.databind.json.JsonMapper;

// HT3.13: DB riêng có bảng của migration 12 (lịch sử biến động, tạm trú/tạm vắng).
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ht313-residents;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ResidentApiTest {

    private static final String PASSWORD =
            "Resident-api-test-password";

    private static final String LIST =
            "/api/v1/apartments/101/residents";

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired JsonMapper mapper;
    @Autowired DataSource dataSource;

    @BeforeAll
    void migrate() {
        new ResourceDatabasePopulator(
                new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new FileSystemResource(Path.of("..", "database", "12_ht3_bluemoon_tables.sql")))
                .execute(dataSource);
    }

    @BeforeEach
    void seed() {
        jdbc.update("DELETE FROM resident_registrations");
        jdbc.update("DELETE FROM resident_events");
        jdbc.update("DELETE FROM residents");
        jdbc.update("DELETE FROM apartments");
        jdbc.update("DELETE FROM app_users");

        jdbc.update("""
            INSERT INTO apartments(id, code, area_m2)
            VALUES (101, 'A101', 70)
            """);

        jdbc.update("""
            INSERT INTO residents(
                id, apartment_id, full_name, is_head, status
            )
            VALUES
                (1001, 101, 'Resident A', TRUE, 'ACTIVE'),
                (1002, 101, 'Resident B', FALSE, 'ACTIVE')
            """);

        jdbc.update("""
            INSERT INTO app_users(
                id, username, password_hash, role_code
            )
            VALUES
                (1, 'bql', ?, 'BQL'),
                (2, 'accountant', ?, 'ACCOUNTANT')
            """,
            passwords.encode(PASSWORD),
            passwords.encode(PASSWORD));
    }

    @Test
    void bothRolesCanReadResidents() throws Exception {
        for (String user : new String[]{"bql", "accountant"}) {
            mvc.perform(get(LIST)
                    .header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].isHead").value(true))
                .andExpect(jsonPath("$[0].status").value("ACTIVE"))
                .andExpect(jsonPath("$[1].isHead").value(false));
        }
    }

    @Test
    void bqlCanCreateAndEditResident() throws Exception {
        String auth = bearer("bql");

        var response = mvc.perform(post(LIST)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "fullName": "Resident C",
                        "phone": "0900000000",
                        "isHead": false
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.fullName").value("Resident C"))
            .andExpect(jsonPath("$.status").value("ACTIVE"))
            .andReturn().getResponse();

        long id = mapper.readTree(
                response.getContentAsString())
                .get("id").asLong();

        mvc.perform(patch("/api/v1/residents/" + id)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "Resident C Updated"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.fullName")
                    .value("Resident C Updated"))
            .andExpect(jsonPath("$.phone")
                    .value("0900000000"));

        assertEquals(3, residentCount());
    }

    @Test
    void rejectsSecondActiveHead() throws Exception {
        String auth = bearer("bql");

        mvc.perform(patch("/api/v1/residents/1002")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"isHead": true}
                    """))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code")
                    .value("ACTIVE_HEAD_EXISTS"));

        mvc.perform(post(LIST)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "fullName": "Another Head",
                        "isHead": true
                    }
                    """))
            .andExpect(status().isConflict());

        assertEquals(1, activeHeadCount());
        assertEquals(2, residentCount());
    }

    @Test
    void bqlCanChangeHouseholdHead() throws Exception {
        String auth = bearer("bql");

        mvc.perform(patch("/api/v1/residents/1001")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"isHead": false}
                    """))
            .andExpect(status().isOk());

        mvc.perform(patch("/api/v1/residents/1002")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"isHead": true}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.isHead").value(true));

        assertEquals(1, activeHeadCount());
    }

    @Test
    void moveOutPreservesHistoryAndReleasesHeadSlot()
            throws Exception {

        String auth = bearer("bql");

        mvc.perform(post("/api/v1/residents/1001/move-out")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"movedOutOn": "2026-12-12"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("MOVED_OUT"))
            .andExpect(jsonPath("$.movedOutOn")
                    .value("2026-12-12"))
            .andExpect(jsonPath("$.isHead").value(true));

        assertEquals(2, residentCount());
        assertEquals(0, activeHeadCount());

        mvc.perform(patch("/api/v1/residents/1002")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"isHead": true}
                    """))
            .andExpect(status().isOk());

        assertEquals(1, activeHeadCount());

        mvc.perform(get(LIST)
                .header("Authorization", auth))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].status")
                    .value("MOVED_OUT"));
    }

    @Test
    void validatesResidentInput() throws Exception {
        String auth = bearer("bql");

        for (String body : new String[]{
                "{}",
                "{\"fullName\":\"\"}",
                "{\"fullName\":\"   \"}",
                "{\"fullName\":123}",
                "{\"fullName\":\"Test\",\"isHead\":\"true\"}",
                "{\"fullName\":\"Test\",\"status\":\"MOVED_OUT\"}"
        }) {
            mvc.perform(post(LIST)
                    .header("Authorization", auth)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(body))
                .andExpect(status().isBadRequest());
        }

        mvc.perform(patch("/api/v1/residents/1001")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": " "}
                    """))
            .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/residents/1001/move-out")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"movedOutOn": "2026-02-30"}
                    """))
            .andExpect(status().isBadRequest());

        assertEquals(2, residentCount());
        assertEquals(1, activeHeadCount());
    }

    @Test
    void accountantCannotWriteResidents() throws Exception {
        String auth = bearer("accountant");

        mvc.perform(post(LIST)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "Forbidden"}
                    """))
            .andExpect(status().isForbidden());

        mvc.perform(patch("/api/v1/residents/1001")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "Forbidden"}
                    """))
            .andExpect(status().isForbidden());

        mvc.perform(post("/api/v1/residents/1001/move-out")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"movedOutOn": "2026-12-12"}
                    """))
            .andExpect(status().isForbidden());

        assertEquals(2, residentCount());
        assertEquals(1, activeHeadCount());
    }

    @Test
    void unauthenticatedWritesReturn401() throws Exception {
        mvc.perform(post(LIST)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "No Session"}
                    """))
            .andExpect(status().isUnauthorized());

        mvc.perform(patch("/api/v1/residents/1001")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"isHead": false}
                    """))
            .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/v1/residents/1001/move-out")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"movedOutOn": "2026-12-12"}
                    """))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void missingResourcesReturn404() throws Exception {
        String auth = bearer("bql");

        mvc.perform(post("/api/v1/apartments/999/residents")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "Test"}
                    """))
            .andExpect(status().isNotFound());

        mvc.perform(patch("/api/v1/residents/9999")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "Test"}
                    """))
            .andExpect(status().isNotFound());
    }

    // Sprint 1 AC-10.4: trùng họ tên vẫn tạo hồ sơ riêng.
    @Test
    void moveOutCannotPrecedeMoveIn() throws Exception {
        String auth = bearer("bql");
        jdbc.update("UPDATE residents SET moved_in_on = DATE '2026-12-01' WHERE id = 1002");

        mvc.perform(post("/api/v1/residents/1002/move-out")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"movedOutOn": "2026-11-30"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.field").value("movedOutOn"));

        assertEquals("ACTIVE", jdbc.queryForObject(
                "SELECT status FROM residents WHERE id = 1002", String.class));

        mvc.perform(post("/api/v1/residents/1002/move-out")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"movedOutOn": "2026-12-01"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("MOVED_OUT"));
    }

    @Test
    void moveInAndMoveOutRejectFutureDates() throws Exception {
        String auth = bearer("bql");
        var today = java.time.LocalDate.now(ResidentEventLog.LOCAL_ZONE);
        String tomorrow = today.plusDays(1).toString();
        String todayText = today.toString();

        mvc.perform(post(LIST)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Tương lai\",\"movedInOn\":\"" + tomorrow + "\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
            .andExpect(jsonPath("$.field").value("movedInOn"));

        assertEquals(2, residentCount());

        mvc.perform(post(LIST)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Hôm nay\",\"movedInOn\":\"" + todayText + "\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.movedInOn").value(todayText));

        mvc.perform(post("/api/v1/residents/1002/move-out")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"movedOutOn\":\"" + tomorrow + "\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
            .andExpect(jsonPath("$.field").value("movedOutOn"));

        assertEquals("ACTIVE", jdbc.queryForObject(
                "SELECT status FROM residents WHERE id = 1002", String.class));

        mvc.perform(post("/api/v1/residents/1002/move-out")
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"movedOutOn\":\"" + todayText + "\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("MOVED_OUT"));
    }

    @Test
    void patchIdNumberRejectsBlankStringsAndOnlyNullClears() throws Exception {
        String auth = bearer("bql");
        String createdJson = mvc.perform(post(LIST)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Cư dân CCCD\",\"idNumber\":\"001090000077\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.idNumber").value("0077"))
            .andReturn().getResponse().getContentAsString();
        long id = mapper.readTree(createdJson).get("id").asLong();

        for (String blankBody : java.util.List.of(
                "{\"idNumber\":\"\"}",
                "{\"idNumber\":\"   \"}",
                "{\"idNumber\":\"\u00A0\"}")) {
            mvc.perform(patch("/api/v1/residents/" + id)
                    .header("Authorization", auth)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(blankBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.field").value("idNumber"));
        }

        assertEquals("001090000077", jdbc.queryForObject(
                "SELECT id_number FROM residents WHERE id = ?", String.class, id));

        mvc.perform(patch("/api/v1/residents/" + id)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"idNumber\":null}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.idNumber").value(org.hamcrest.Matchers.nullValue()));

        assertEquals(null, jdbc.queryForObject(
                "SELECT id_number FROM residents WHERE id = ?", String.class, id));
    }

    @Test
    void sameFullNameCreatesSeparateResidents() throws Exception {
        String auth = bearer("bql");

        for (int i = 0; i < 2; i++) {
            mvc.perform(post(LIST)
                    .header("Authorization", auth)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"fullName": "Resident A"}
                        """))
                .andExpect(status().isCreated());
        }

        assertEquals(3, jdbc.queryForObject("""
            SELECT COUNT(*) FROM residents
            WHERE apartment_id = 101 AND full_name = 'Resident A'
            """, Integer.class));
    }

    // Sprint 1 AC-11.4: sửa thông tin không được chuyển căn.
    @Test
    void patchCannotChangeApartment() throws Exception {
        jdbc.update("""
            INSERT INTO apartments(id, code, area_m2)
            VALUES (102, 'A102', 65)
            """);

        mvc.perform(patch("/api/v1/residents/1001")
                .header("Authorization", bearer("bql"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "Resident A", "apartmentId": 102}
                    """))
            .andExpect(status().isBadRequest());

        assertEquals(101L, jdbc.queryForObject(
                "SELECT apartment_id FROM residents WHERE id = 1001",
                Long.class));
    }

        @Test
    void patchDistinguishesMissingPhoneFromExplicitNull()
            throws Exception {

        String auth = bearer("bql");
        String path = "/api/v1/residents/1001";

        jdbc.update(
                "UPDATE residents SET phone = ? WHERE id = 1001",
                "0900000000");

        // Missing phone must preserve the existing value.
        mvc.perform(patch(path)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": "Resident Updated"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.phone").value("0900000000"));

        assertEquals("0900000000", jdbc.queryForObject(
                "SELECT phone FROM residents WHERE id = 1001",
                String.class));

        // Explicit null must clear the phone.
        mvc.perform(patch(path)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"phone": null}
                    """))
            .andExpect(status().isOk());

        assertEquals(1, jdbc.queryForObject("""
            SELECT COUNT(*) FROM residents
            WHERE id = 1001 AND phone IS NULL
            """, Integer.class));
    }

    @Test
    void patchRejectsExplicitNullNameAndHead()
            throws Exception {

        String auth = bearer("bql");
        String path = "/api/v1/residents/1001";

        mvc.perform(patch(path)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName": null}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.field").value("fullName"));

        mvc.perform(patch(path)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"isHead": null}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.field").value("isHead"));

        assertEquals("Resident A", jdbc.queryForObject(
                "SELECT full_name FROM residents WHERE id = 1001",
                String.class));

        assertEquals(1, activeHeadCount());
        assertEquals(2, residentCount());
    }

    @Test
    void concurrentHeadAssignmentsAllowOnlyOneActiveHead()
            throws Exception {

        jdbc.update("""
            UPDATE residents
            SET is_head = FALSE
            WHERE apartment_id = 101
            """);

        String auth1 = bearer("bql");
        String auth2 = bearer("bql");

        var ready = new java.util.concurrent.CountDownLatch(2);
        var start = new java.util.concurrent.CountDownLatch(1);
        var executor = java.util.concurrent.Executors
                .newFixedThreadPool(2);

        try {
            var first = executor.submit(() -> {
                ready.countDown();

                if (!start.await(10,
                        java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Start timeout");
                }

                return mvc.perform(
                        patch("/api/v1/residents/1001")
                            .header("Authorization", auth1)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"isHead": true}
                                """))
                    .andReturn().getResponse();
            });

            var second = executor.submit(() -> {
                ready.countDown();

                if (!start.await(10,
                        java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Start timeout");
                }

                return mvc.perform(
                        patch("/api/v1/residents/1002")
                            .header("Authorization", auth2)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"isHead": true}
                                """))
                    .andReturn().getResponse();
            });

            org.junit.jupiter.api.Assertions.assertTrue(
                    ready.await(10,
                        java.util.concurrent.TimeUnit.SECONDS));

            start.countDown();

            var response1 = first.get(
                    20, java.util.concurrent.TimeUnit.SECONDS);

            var response2 = second.get(
                    20, java.util.concurrent.TimeUnit.SECONDS);

            var statuses = java.util.stream.Stream.of(
                    response1.getStatus(),
                    response2.getStatus())
                    .sorted()
                    .toList();

            assertEquals(java.util.List.of(200, 409), statuses);

            var rejected = response1.getStatus() == 409
                    ? response1 : response2;

            assertEquals("ACTIVE_HEAD_EXISTS",
                    mapper.readTree(rejected.getContentAsString())
                        .get("code").asString());

            assertEquals(1, activeHeadCount());
            assertEquals(2, residentCount());

        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }
private int residentCount() {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM residents",
                Integer.class);
    }

    private int activeHeadCount() {
        return jdbc.queryForObject("""
            SELECT COUNT(*) FROM residents
            WHERE apartment_id = 101
              AND is_head = TRUE
              AND status = 'ACTIVE'
            """, Integer.class);
    }

    private String bearer(String username) throws Exception {
        String request = mapper.writeValueAsString(
                Map.of(
                    "username", username,
                    "password", PASSWORD));

        String response = mvc.perform(
                post("/api/v1/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(request))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();

        return "Bearer " + mapper.readTree(response)
                .get("accessToken").asString();
    }
}