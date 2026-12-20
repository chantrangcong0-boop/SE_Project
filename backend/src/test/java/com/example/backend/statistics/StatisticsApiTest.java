package com.example.backend.statistics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import javax.sql.DataSource;
import com.example.backend.auth.UserDto;
import com.example.backend.security.TokenStore;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** HT3.15: số liệu thống kê tổng hợp. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ht315-statistics;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class StatisticsApiTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;
    @Autowired TokenStore tokens;

    @BeforeAll
    void migrate() throws Exception {
        Path database = Path.of("..", "database");
        String payments = Files.readString(database.resolve("08_sprint3_payments.sql"))
                .replace(" COLLATE utf8mb4_0900_bin", "");
        new ResourceDatabasePopulator(new FileSystemResource(database.resolve("05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new ByteArrayResource(payments.getBytes(StandardCharsets.UTF_8), "Sprint 3 DDL for H2"),
                new FileSystemResource(database.resolve("12_ht3_bluemoon_tables.sql")),
                new ClassPathResource("h2/ht3-billing-alter.sql")).execute(dataSource);
        jdbc.execute("""
                CREATE TABLE payment_voids (
                    payment_id BIGINT PRIMARY KEY REFERENCES receivable_payments(id),
                    reason TEXT NOT NULL, voided_by BIGINT NOT NULL REFERENCES app_users(id),
                    voided_at_utc DATETIME(6) NOT NULL)
                """);
    }

    @Test
    void countsRegistrationsFromStartUntilExclusiveEndInVietnam() {
        Clock midnight = Clock.fixed(Instant.parse("2026-12-19T17:00:00Z"), ZoneId.of("UTC"));
        jdbc.update("DELETE FROM resident_registrations");
        jdbc.update("""
                INSERT INTO resident_registrations(resident_id,kind,starts_on,ends_on,reason,created_by,created_at_utc)
                VALUES (1,'TEMP_RESIDENCE','2026-12-19','2026-12-20','Ended',1,'2026-12-18 00:00:00'),
                       (2,'TEMP_ABSENCE','2026-12-20','2026-12-21','Starts today',1,'2026-12-18 00:00:00'),
                       (3,'TEMP_RESIDENCE','2026-12-21',NULL,'Upcoming',1,'2026-12-18 00:00:00'),
                       (4,'TEMP_ABSENCE','2025-01-01',NULL,'Moved out',1,'2025-01-01 00:00:00')
                """);

        var overview = new StatisticsService(jdbc, midnight).overview();
        assertEquals(LocalDate.of(2026, 12, 20), overview.asOf());
        assertEquals(0L, overview.activeRegistrations().get("TEMP_RESIDENCE"));
        assertEquals(1L, overview.activeRegistrations().get("TEMP_ABSENCE"));
    }

    @BeforeEach
    void seed() {
        for (String table : List.of("payment_voids", "receivable_payments", "receivables", "billing_targets",
                "billing_period_fees", "billing_periods", "fee_rates", "fee_types", "donations", "donation_campaigns",
                "vehicles", "resident_registrations", "resident_events", "residents", "apartments", "app_users")) {
            jdbc.update("DELETE FROM " + table);
        }
        tokens.revokeAllForUser(1);
        tokens.revokeAllForUser(2);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES (1,'st_kt','unused','ACCOUNTANT')");
        jdbc.update("INSERT INTO apartments(id,code,area_m2) VALUES (101,'A101',70),(102,'A102',60),(103,'A103',50)");
        jdbc.update("INSERT INTO residents(id,apartment_id,full_name,is_head,status,gender,date_of_birth) VALUES "
                + "(1,101,'Một',TRUE,'ACTIVE','MALE',?),(2,101,'Hai',FALSE,'ACTIVE','FEMALE',?),"
                + "(3,102,'Ba',TRUE,'ACTIVE',NULL,NULL)", today.minusYears(40), today.minusYears(10));
        jdbc.update("INSERT INTO residents(id,apartment_id,full_name,is_head,status,moved_out_on) VALUES "
                + "(4,103,'Đã chuyển',FALSE,'MOVED_OUT','2026-01-01')");
        jdbc.update("INSERT INTO resident_registrations(resident_id,kind,starts_on,ends_on,reason,created_by,created_at_utc) "
                + "VALUES (2,'TEMP_ABSENCE',?,NULL,'Đi học',1,'2026-01-01 00:00:00'),"
                + "(3,'TEMP_ABSENCE','2020-01-01','2020-02-01','Cũ',1,'2026-01-01 00:00:00')", today.minusDays(3));
        jdbc.update("INSERT INTO vehicles(apartment_id,vehicle_type,plate_number,status,registered_on,removed_on,created_by) "
                + "VALUES (101,'MOTORBIKE','29X1-00001','ACTIVE','2020-01-01',NULL,1),"
                + "(102,'CAR','30K-000.01','REMOVED','2020-01-01','2020-02-01',1)");
        jdbc.update("INSERT INTO fee_types(id,code,name,calculation_method) VALUES (1,'DEMO','Demo','fixed')");
        jdbc.update("INSERT INTO fee_rates(id,fee_type_id,unit_price_vnd,effective_from) VALUES (1,1,100000,'2000-01-01')");
        jdbc.update("INSERT INTO billing_periods(id,period_code,starts_on,ends_before,status) "
                + "VALUES (1,'2026-11','2026-11-01','2026-12-01','OPEN')");
        jdbc.update("INSERT INTO billing_period_fees VALUES (1,1)");
        jdbc.update("INSERT INTO billing_targets VALUES (1,1,101),(1,1,102)");
        jdbc.update("""
                INSERT INTO receivables(id,billing_period_id,fee_type_id,apartment_id,fee_rate_id,calculation_method,
                    area_m2,unit_price_vnd,amount_vnd,issued_at_utc,issued_by,status)
                VALUES (11,1,1,101,1,'fixed',NULL,100000,100000,'2026-11-01 00:00:00',1,'UNPAID'),
                       (12,1,1,102,1,'fixed',NULL,100000,100000,'2026-11-01 00:00:00',1,'UNPAID')
                """);
        jdbc.update("""
                INSERT INTO receivable_payments(id,receivable_id,receipt_code,amount_vnd,paid_after_vnd,client_request_id,
                    recorded_at_utc,recorded_by) VALUES (21,11,'R-1',60000,60000,'a','2026-11-02 00:00:00',1),
                    (22,12,'R-2',100000,100000,'b','2026-11-02 00:00:00',1)
                """);
        jdbc.update("INSERT INTO payment_voids VALUES (22,'Nhầm',1,'2026-11-03 00:00:00')");
        jdbc.update("INSERT INTO donation_campaigns(id,code,name,starts_on,status,created_by,created_at_utc) "
                + "VALUES (5,'QUY','Quỹ','2026-12-01','OPEN',1,'2026-12-01 00:00:00')");
        jdbc.update("INSERT INTO donations(campaign_id,apartment_id,amount_vnd,payment_method,client_request_id,"
                + "recorded_at_utc,recorded_by) VALUES (5,101,300000,'CASH','d1','2026-12-01 00:00:00',1),"
                + "(5,102,200000,'TRANSFER','d2','2026-12-01 00:00:00',1)");
    }

    private String managerAuth() {
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES (2,'st_bql','unused','BQL')");
        var version = jdbc.queryForObject("SELECT session_changed_at FROM app_users WHERE id=2", LocalDateTime.class);
        return "Bearer " + tokens.issue(new UserDto(2, "st_bql", "BQL"), version).value();
    }

    @Test
    void groupsResidentsOnTheirEighteenthAndSixtiethBirthdays() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        jdbc.update("UPDATE residents SET date_of_birth=? WHERE id=1", today.minusYears(18));
        jdbc.update("UPDATE residents SET date_of_birth=? WHERE id=2", today.minusYears(60));
        jdbc.update("UPDATE residents SET date_of_birth=? WHERE id=3", today.minusYears(18).plusDays(1));

        mvc.perform(get("/api/v1/statistics/overview").header("Authorization", managerAuth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.residentsByAge.UNDER_18").value(1))
                .andExpect(jsonPath("$.residentsByAge.FROM_18_TO_59").value(1))
                .andExpect(jsonPath("$.residentsByAge.FROM_60").value(1))
                .andExpect(jsonPath("$.residentsByAge.UNKNOWN").value(0));
    }

    @Test
    void keepsEmptyPeriodsAndCampaignsAndExcludesAllVoidedPayments() throws Exception {
        jdbc.update("INSERT INTO billing_periods(id,period_code,starts_on,ends_before,status) "
                + "VALUES (2,'2026-12','2026-12-01','2027-01-01','OPEN')");
        jdbc.update("INSERT INTO payment_voids VALUES (21,'Nhầm',1,'2026-11-03 00:00:00')");
        jdbc.update("DELETE FROM donations");

        mvc.perform(get("/api/v1/statistics/overview").header("Authorization", managerAuth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.collection[0].periodId").value(2))
                .andExpect(jsonPath("$.collection[0].receivableCount").value(0))
                .andExpect(jsonPath("$.collection[0].dueVndExact").value("0"))
                .andExpect(jsonPath("$.collection[0].paidVndExact").value("0"))
                .andExpect(jsonPath("$.collection[1].dueVndExact").value("200000"))
                .andExpect(jsonPath("$.collection[1].paidVndExact").value("0"))
                .andExpect(jsonPath("$.donations[0].donationCount").value(0))
                .andExpect(jsonPath("$.donations[0].totalVndExact").value("0"));
    }

    @Test
    void sumsDonationsBeyondJavascriptSafeIntegersWithoutRounding() throws Exception {
        jdbc.update("UPDATE donations SET amount_vnd=9007199254740993 WHERE client_request_id='d1'");
        mvc.perform(get("/api/v1/statistics/overview").header("Authorization", managerAuth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.donations[0].donationCount").value(2))
                .andExpect(jsonPath("$.donations[0].totalVndExact").value("9007199254940993"));
    }

    @Test
    void overviewAggregatesEveryArea() throws Exception {
        var version = jdbc.queryForObject("SELECT session_changed_at FROM app_users WHERE id=1", LocalDateTime.class);
        String auth = "Bearer " + tokens.issue(new UserDto(1, "st_kt", "ACCOUNTANT"), version).value();
        mvc.perform(get("/api/v1/statistics/overview").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentCount").value(3))
                .andExpect(jsonPath("$.occupiedApartmentCount").value(2))
                .andExpect(jsonPath("$.residentCount").value(3))
                .andExpect(jsonPath("$.residentsByGender.MALE").value(1))
                .andExpect(jsonPath("$.residentsByGender.UNKNOWN").value(1))
                .andExpect(jsonPath("$.residentsByAge.UNDER_18").value(1))
                .andExpect(jsonPath("$.residentsByAge.FROM_18_TO_59").value(1))
                .andExpect(jsonPath("$.activeRegistrations.TEMP_ABSENCE").value(1))
                .andExpect(jsonPath("$.activeRegistrations.TEMP_RESIDENCE").value(0))
                .andExpect(jsonPath("$.activeVehicles.MOTORBIKE").value(1))
                .andExpect(jsonPath("$.activeVehicles.CAR").value(0))
                .andExpect(jsonPath("$.collection[0].due").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.collection[0].paid").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.donations[0].total").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.collection[0].dueVndExact").value("200000"))
                .andExpect(jsonPath("$.collection[0].paidVndExact").value("60000"))
                .andExpect(jsonPath("$.donations[0].totalVndExact").value("500000"));
        mvc.perform(get("/api/v1/statistics/overview")).andExpect(status().isUnauthorized());
    }
}
