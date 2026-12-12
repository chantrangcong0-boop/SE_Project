package com.example.backend.apartment;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ResidentApiTest {

    private static final String PASSWORD =
            "Resident-api-test-password";

    private static final String LIST =
            "/api/v1/apartments/101/residents";

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired JsonMapper mapper;

    @BeforeEach
    void seed() {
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