package com.example.backend.apartment;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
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
            mvc.perform(get("/api/v1/apartments").param("code", "A10¹").header("Authorization", bearer(user)))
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
    void rejectsUnicodeWhitespaceOnlyCodesAndTrimsUnicodeWhitespace() throws Exception {
        String authorization = bearer("bql");
        String nonBreakingSpace = "\u00a0";

        mvc.perform(get("/api/v1/apartments").param("code", nonBreakingSpace)
                    .header("Authorization", authorization))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("code"));
        mvc.perform(post("/api/v1/apartments").header("Authorization", authorization)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(mapper.writeValueAsString(Map.of("code", nonBreakingSpace, "areaM2", 70))))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("code"));
        mvc.perform(get("/api/v1/apartments").header("Authorization", authorization))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3));

        mvc.perform(post("/api/v1/apartments").header("Authorization", authorization)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(mapper.writeValueAsString(Map.of(
                            "code", nonBreakingSpace + "a104" + nonBreakingSpace,
                            "areaM2", 70))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value("A104"));
    }

    @Test
    void createAndSearchUseTheSameUnicodeUppercaseRule() throws Exception {
        String authorization = bearer("bql");

        mvc.perform(post("/api/v1/apartments").header("Authorization", authorization)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(mapper.writeValueAsString(Map.of("code", "QT-ß5", "areaM2", 70))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value("QT-SS5"));
        mvc.perform(get("/api/v1/apartments").param("code", "QT-ß5")
                    .header("Authorization", authorization))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].code").value("QT-SS5"))
            .andExpect(jsonPath("$[1]").doesNotExist());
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

    @Test
    void bqlCanCreateUpdateAndDeleteAnEmptyApartment() throws Exception {
        String authorization = bearer("bql");
        var created = mvc.perform(post("/api/v1/apartments").header("Authorization", authorization)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"code":" a,104 ","areaM2":62.5}
                        """))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value("A,104"))
            .andExpect(jsonPath("$.areaM2").value(62.5)).andReturn().getResponse();
        String path = created.getHeader("Location");
        mvc.perform(get("/api/v1/apartments").param("code", "a,104").header("Authorization", authorization))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].code").value("A,104"));
        mvc.perform(patch(path).header("Authorization", authorization).contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"areaM2":71.25,"version":0}
                        """))
            .andExpect(status().isOk()).andExpect(jsonPath("$.code").value("A,104"))
            .andExpect(jsonPath("$.areaM2").value(71.25)).andExpect(jsonPath("$.version").value(1));
        mvc.perform(get(path).header("Authorization", bearer("accountant")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.areaM2").value(71.25));
        mvc.perform(delete(path).header("Authorization", authorization))
            .andExpect(status().isNoContent());
        mvc.perform(get(path).header("Authorization", authorization))
            .andExpect(status().isNotFound());
    }

    @Test
    void rejectsDuplicateCodeInvalidAreaAndCodeChanges() throws Exception {
        String authorization = bearer("bql");
        mvc.perform(post("/api/v1/apartments").header("Authorization", authorization)
                    .contentType(MediaType.APPLICATION_JSON).content("""
                        {"code":" a101 ","areaM2":70}
                        """))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_APARTMENT_CODE"));
        for (String body : List.of("{}", "{\"areaM2\":0,\"version\":0}", "{\"areaM2\":1.001,\"version\":0}",
                "{\"areaM2\":1000000,\"version\":0}", "{\"areaM2\":\"71.5\",\"version\":0}",
                "{\"code\":\"NEW\",\"areaM2\":71,\"version\":0}")) {
            mvc.perform(patch("/api/v1/apartments/101").header("Authorization", authorization)
                    .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        }
        mvc.perform(get("/api/v1/apartments/101").header("Authorization", authorization))
            .andExpect(status().isOk()).andExpect(jsonPath("$.code").value("A101"))
            .andExpect(jsonPath("$.areaM2").value(70));
    }

    @Test
    void staleAreaFormCannotOverwriteASavedChange() throws Exception {
        // CX-11-01 · QĐ-V2-07: two BQL sessions open the area form at version 0.
        String first = bearer("bql");
        String second = bearer("bql");
        mvc.perform(get("/api/v1/apartments/101").header("Authorization", second))
            .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(0));
        mvc.perform(patch("/api/v1/apartments/101").header("Authorization", first)
                .contentType(MediaType.APPLICATION_JSON).content("{\"areaM2\":82.75,\"version\":0}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.areaM2").value(82.75))
            .andExpect(jsonPath("$.version").value(1));
        // The second form still holds 70 m² and version 0: saving it unchanged must not undo the first change.
        mvc.perform(patch("/api/v1/apartments/101").header("Authorization", second)
                .contentType(MediaType.APPLICATION_JSON).content("{\"areaM2\":70,\"version\":0}"))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_DATA"));
        mvc.perform(get("/api/v1/apartments/101").header("Authorization", second))
            .andExpect(status().isOk()).andExpect(jsonPath("$.areaM2").value(82.75))
            .andExpect(jsonPath("$.version").value(1));
        // After reloading, saving the same value matches the version and does not raise it.
        mvc.perform(patch("/api/v1/apartments/101").header("Authorization", second)
                .contentType(MediaType.APPLICATION_JSON).content("{\"areaM2\":82.75,\"version\":1}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
    }

    @Test
    void areaUpdateRequiresAWholeNonNegativeVersion() throws Exception {
        String authorization = bearer("bql");
        for (String version : List.of("", ",\"version\":null", ",\"version\":\"0\"", ",\"version\":0.5",
                ",\"version\":-1", ",\"version\":true")) {
            mvc.perform(patch("/api/v1/apartments/101").header("Authorization", authorization)
                    .contentType(MediaType.APPLICATION_JSON).content("{\"areaM2\":71" + version + "}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("version"));
        }
        mvc.perform(get("/api/v1/apartments/101").header("Authorization", authorization))
            .andExpect(status().isOk()).andExpect(jsonPath("$.areaM2").value(70))
            .andExpect(jsonPath("$.version").value(0));
    }

    @Test
    void deletePreservesResidentsAndRequiresBql() throws Exception {
        String path = "/api/v1/apartments/101";
        mvc.perform(delete(path)).andExpect(status().isUnauthorized());
        mvc.perform(delete(path).header("Authorization", bearer("accountant"))).andExpect(status().isForbidden());
        String authorization = bearer("bql");
        mvc.perform(delete(path).header("Authorization", authorization))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("APARTMENT_HAS_RESIDENTS"));
        mvc.perform(get(path + "/residents").header("Authorization", authorization))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2));
        mvc.perform(delete("/api/v1/apartments/999").header("Authorization", authorization))
            .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("APARTMENT_NOT_FOUND"));
    }

    private String bearer(String username) throws Exception {
        String request = mapper.writeValueAsString(Map.of("username", username, "password", PASSWORD));
        String response = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + mapper.readTree(response).get("accessToken").asString();
    }
}
