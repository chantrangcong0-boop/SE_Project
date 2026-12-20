package com.example.backend.apartment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;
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

/** Xóa căn bị khóa ngoại chặn phải báo đúng loại liên kết, không quy hết về cư dân. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:apartment-delete-links;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ApartmentDeleteLinksApiTest {
    private static final String PASSWORD = UUID.randomUUID().toString();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;
    @Autowired PasswordEncoder passwords;
    @Autowired JsonMapper mapper;

    @BeforeAll
    void migrate() {
        new ResourceDatabasePopulator(
                new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new FileSystemResource(Path.of("..", "database", "12_ht3_bluemoon_tables.sql")))
                .execute(dataSource);
    }

    @BeforeEach
    void seed() {
        jdbc.update("DELETE FROM donations");
        jdbc.update("DELETE FROM donation_campaigns");
        jdbc.update("DELETE FROM vehicles");
        jdbc.update("DELETE FROM resident_events");
        jdbc.update("DELETE FROM residents");
        jdbc.update("DELETE FROM apartments");
        jdbc.update("DELETE FROM app_users");
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES (1,'del_bql',?,'BQL')",
                passwords.encode(PASSWORD));
        jdbc.update("INSERT INTO apartments(id,code,area_m2) VALUES "
                + "(201,'V201',70),(202,'D202',70),(203,'H203',70),(204,'R204',70),(205,'E205',70)");
        jdbc.update("INSERT INTO vehicles(apartment_id,vehicle_type,plate_number,status,registered_on,created_by) "
                + "VALUES (201,'MOTORBIKE','29X1-11111','ACTIVE',DATE '2026-12-01',1)");
        jdbc.update("INSERT INTO donation_campaigns(id,code,name,starts_on,status,created_by,created_at_utc) "
                + "VALUES (1,'QUY-1','Quỹ thử',DATE '2026-12-01','OPEN',1,CURRENT_TIMESTAMP)");
        jdbc.update("INSERT INTO donations(campaign_id,apartment_id,amount_vnd,payment_method,client_request_id,"
                + "recorded_at_utc,recorded_by) VALUES (1,202,50000,'CASH','req-1',CURRENT_TIMESTAMP,1)");
        // Cư dân đã chuyển sang căn R204; căn H203 chỉ còn lịch sử biến động.
        jdbc.update("INSERT INTO residents(id,apartment_id,full_name) VALUES (3001,204,'Cư dân thử')");
        jdbc.update("INSERT INTO resident_events(resident_id,apartment_id,event_type,occurred_on,actor_id,recorded_at_utc) "
                + "VALUES (3001,203,'MOVED_OUT',DATE '2026-12-01',1,CURRENT_TIMESTAMP)");
    }

    @Test
    void eachBlockingLinkReportsItsOwnCode() throws Exception {
        String authorization = bearer();
        expectConflict(authorization, 201, "APARTMENT_HAS_VEHICLES");
        expectConflict(authorization, 202, "APARTMENT_HAS_DONATIONS");
        expectConflict(authorization, 203, "APARTMENT_HAS_RESIDENT_HISTORY");
        expectConflict(authorization, 204, "APARTMENT_HAS_RESIDENTS");
        assertEquals(4, jdbc.queryForObject("SELECT COUNT(*) FROM apartments WHERE id BETWEEN 201 AND 204", Integer.class));
        mvc.perform(delete("/api/v1/apartments/205").header("Authorization", authorization))
            .andExpect(status().isNoContent());
    }

    private void expectConflict(String authorization, long apartmentId, String code) throws Exception {
        mvc.perform(delete("/api/v1/apartments/" + apartmentId).header("Authorization", authorization))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value(code));
    }

    private String bearer() throws Exception {
        String request = mapper.writeValueAsString(Map.of("username", "del_bql", "password", PASSWORD));
        String response = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + mapper.readTree(response).get("accessToken").asString();
    }
}
