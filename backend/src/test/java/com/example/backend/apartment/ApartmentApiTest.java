package com.example.backend.apartment;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class ApartmentApiTest {
    private static final String PASSWORD = "Apartment-api-test-password";

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired JsonMapper mapper;

    @BeforeEach
    void seed() {
        jdbc.update("DELETE FROM residents");
        jdbc.update("DELETE FROM apartments");
        jdbc.update("DELETE FROM app_users");
        jdbc.update("INSERT INTO apartments(id,code,area_m2) VALUES "
                + "(101,'A101',70),(102,'A102',62.5),(103,'B201',82)");
        jdbc.update("INSERT INTO residents(id,apartment_id,full_name) VALUES "
                + "(1001,101,'Resident A101-01'),(1002,101,'Resident A101-02'),(1003,103,'Resident B201-01')");
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES (1,'bql',?,'BQL'),(2,'accountant',?,'ACCOUNTANT')",
                passwords.encode(PASSWORD), passwords.encode(PASSWORD));
    }

    @Test
    void bothRolesCanReadAndSearchExactCaseInsensitiveCode() throws Exception {
        for (String user : new String[] {"bql", "accountant"}) {
            mvc.perform(get("/api/v1/apartments").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$[0].id").value(101)).andExpect(jsonPath("$[1].id").value(102))
                .andExpect(jsonPath("$[2].id").value(103));
            mvc.perform(get("/api/v1/apartments").param("code", "A101").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(101))
                .andExpect(jsonPath("$[1]").doesNotExist());
            mvc.perform(get("/api/v1/apartments").param("code", "  a101  ").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(101))
                .andExpect(jsonPath("$[1]").doesNotExist());
            mvc.perform(get("/api/v1/apartments").param("code", "A10").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
            mvc.perform(get("/api/v1/apartments").param("code", "Z999").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
            mvc.perform(get("/api/v1/apartments/101").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.code").value("A101"));
            mvc.perform(get("/api/v1/apartments/101/residents").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].apartmentId").value(101));
        }
    }

    @Test
    void validatesInvalidSearchParameters() throws Exception {
        mvc.perform(get("/api/v1/apartments").param("code", " ").header("Authorization", bearer("bql")))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("code"));
        mvc.perform(get("/api/v1/apartments").param("code", "A101", "B201").header("Authorization", bearer("bql")))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("code"));
        mvc.perform(get("/api/v1/apartments").param("code", "A".repeat(33)).header("Authorization", bearer("bql")))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("code"));
    }

    @Test
    void returnsApartmentAndResidentsWithoutCrossApartmentLeakage() throws Exception {
        for (String user : new String[] {"bql", "accountant"}) {
            mvc.perform(get("/api/v1/apartments/101").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.code").value("A101"))
                .andExpect(jsonPath("$.areaM2").value(70));
            mvc.perform(get("/api/v1/apartments/101/residents").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(1001))
                .andExpect(jsonPath("$[1].id").value(1002)).andExpect(jsonPath("$[0].apartmentId").value(101))
                .andExpect(jsonPath("$[2]").doesNotExist());
            mvc.perform(get("/api/v1/apartments/102/residents").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
            mvc.perform(get("/api/v1/apartments/103/residents").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(1003))
                .andExpect(jsonPath("$[0].apartmentId").value(103)).andExpect(jsonPath("$[1]").doesNotExist());
        }
    }

    @Test
    void returnsContractErrorsForMissingAndInvalidApartmentIds() throws Exception {
        for (String user : new String[] {"bql", "accountant"}) {
            for (String path : new String[] {"/api/v1/apartments/999", "/api/v1/apartments/999/residents"}) {
                mvc.perform(get(path).header("Authorization", bearer(user))).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("APARTMENT_NOT_FOUND"));
            }
        }
        mvc.perform(get("/api/v1/apartments/not-a-number").header("Authorization", bearer("bql")))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("apartmentId"));
    }

    @Test
    void readApisRequireOneValidBearerSession() throws Exception {
        for (String path : new String[] {
                "/api/v1/apartments", "/api/v1/apartments/101", "/api/v1/apartments/101/residents"}) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
            mvc.perform(get(path).header("Authorization", "Bearer " + "a".repeat(43)))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        }
    }

    private String bearer(String username) throws Exception {
        String request = mapper.writeValueAsString(Map.of("username", username, "password", PASSWORD));
        String response = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + mapper.readTree(response).get("accessToken").asString();
    }
}
