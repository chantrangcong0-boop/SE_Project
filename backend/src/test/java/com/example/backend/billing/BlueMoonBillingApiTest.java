package com.example.backend.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.LocalDateTime;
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
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** HT3.12: phí gửi xe theo số xe, phí thu hộ theo chỉ số, đợt đóng góp tự nguyện. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ht312-billing;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class BlueMoonBillingApiTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;
    @Autowired TokenStore tokens;

    @BeforeAll
    void migrate() {
        new ResourceDatabasePopulator(
                new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new FileSystemResource(Path.of("..", "database", "12_ht3_bluemoon_tables.sql")),
                new ClassPathResource("h2/ht3-billing-alter.sql"),
                new ClassPathResource("h2/v2-vehicle-plate-key.sql")).execute(dataSource);
    }

    @BeforeEach
    void seed() {
        for (String table : List.of("donations", "donation_campaigns", "utility_readings", "vehicles", "receivables",
                "billing_targets", "billing_period_fees", "billing_periods", "fee_rates", "fee_types", "app_users",
                "apartments")) {
            jdbc.update("DELETE FROM " + table);
        }
        tokens.revokeAllForUser(1);
        tokens.revokeAllForUser(2);
        jdbc.update("INSERT INTO app_users(id,username,password_hash,role_code) VALUES "
                + "(1,'bm_bql','unused','BQL'),(2,'bm_kt','unused','ACCOUNTANT')");
        jdbc.update("INSERT INTO apartments(id,code,area_m2) VALUES (101,'A101',70),(102,'A102',60),(103,'A103',80)");
        jdbc.update("INSERT INTO fee_types(id,code,name,calculation_method) VALUES "
                + "(1,'GUI-XE-MAY','Gửi xe máy','per_motor'),(2,'GUI-OTO','Gửi ô tô','per_car'),(3,'DIEN','Điện','per_unit')");
        jdbc.update("INSERT INTO fee_rates(fee_type_id,unit_price_vnd,effective_from) VALUES "
                + "(1,70000,'2000-01-01'),(2,1200000,'2000-01-01'),(3,3500,'2000-01-01')");
        jdbc.update("INSERT INTO billing_periods(id,period_code,starts_on,ends_before,status) VALUES "
                + "(1,'2026-12','2026-12-01','2027-01-01','OPEN')");
        jdbc.update("INSERT INTO billing_period_fees VALUES (1,1),(1,2),(1,3)");
        jdbc.update("INSERT INTO billing_targets VALUES (1,1,101),(1,1,102),(1,1,103),(1,2,101),(1,2,102),"
                + "(1,3,101),(1,3,102),(1,3,103)");
        jdbc.update("""
                INSERT INTO vehicles(apartment_id,vehicle_type,plate_number,status,registered_on,removed_on,created_by)
                VALUES (101,'MOTORBIKE','29X1-00001','ACTIVE','2020-01-01',NULL,1),
                       (101,'MOTORBIKE','29X1-00002','ACTIVE','2020-01-01',NULL,1),
                       (101,'BICYCLE',NULL,'ACTIVE','2020-01-01',NULL,1),
                       (102,'MOTORBIKE','29X1-00003','REMOVED','2020-01-01','2020-06-01',1),
                       (102,'CAR','30K-000.01','ACTIVE','2020-01-01',NULL,1)
                """);
    }

    @Test
    void parkingFeesCountActiveVehiclesAndSkipApartmentsWithout() throws Exception {
        String auth = bearer(2, "bm_kt", "ACCOUNTANT");
        receivables("/preview", 1, auth).andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].apartmentCode").value("A101"))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.items[0].amountVnd").value(140000))
                .andExpect(jsonPath("$.skipped.length()").value(2))
                .andExpect(jsonPath("$.issues").isEmpty());
        receivables("/issue", 1, auth).andExpect(status().isCreated())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].quantity").value(2))
                .andExpect(jsonPath("$[0].calculationMethod").value("per_motor"));
        receivables("/preview", 2, auth).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].apartmentCode").value("A102"))
                .andExpect(jsonPath("$.items[0].amountVnd").value(1200000));
        jdbc.update("UPDATE vehicles SET status='REMOVED', removed_on='2020-02-01' WHERE vehicle_type='CAR'");
        receivables("/issue", 2, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOTHING_TO_ISSUE"));
    }

    @Test
    void parkingFeeCountsEquivalentLegacyPlateRowsOnce() throws Exception {
        jdbc.execute("DROP INDEX uq_vehicles_active_plate_key");
        try {
            jdbc.update("""
                    INSERT INTO vehicles(apartment_id,vehicle_type,plate_number,status,registered_on,created_by)
                    VALUES (101,'MOTORBIKE','29X100001','ACTIVE','2020-01-01',1)
                    """);
            receivables("/preview", 1, bearer(2, "bm_kt", "ACCOUNTANT"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[0].apartmentCode").value("A101"))
                    .andExpect(jsonPath("$.items[0].quantity").value(2))
                    .andExpect(jsonPath("$.items[0].amountVnd").value(140000));
        } finally {
            jdbc.update("DELETE FROM vehicles WHERE plate_number = '29X100001'");
            jdbc.execute("CREATE UNIQUE INDEX uq_vehicles_active_plate_key ON vehicles(active_plate_key)");
        }
    }

    @Test
    void rejectsAnOldPreviewWhenOnlySkippedApartmentsChange() throws Exception {
        String bql = bearer(1, "bm_bql", "BQL");
        String before = receivables("/preview", 1, bql).andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].apartmentCode").value("A101"))
                .andExpect(jsonPath("$.totalVndExact").value("140000"))
                .andExpect(jsonPath("$.skipped.length()").value(2))
                .andReturn().getResponse().getContentAsString();
        String oldKey = com.jayway.jsonpath.JsonPath.read(before, "$.previewKey");
        String period = mvc.perform(get("/api/v1/billing/periods/1").header("Authorization", bql))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String version = com.jayway.jsonpath.JsonPath.read(period, "$.scopeVersion");
        mvc.perform(patch("/api/v1/billing/periods/1/scope").header("Authorization", bql)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"scopeVersion":"%s","version":0,"fees":[
                          {"feeTypeId":1,"apartmentIds":[101,102]},
                          {"feeTypeId":2,"apartmentIds":[101,102]},
                          {"feeTypeId":3,"apartmentIds":[101,102,103]}]}
                        """.formatted(version))).andExpect(status().isOk());

        String issueBody = """
                {"periodId":1,"feeTypeId":1,"previewKey":"%s"}
                """;
        write("/api/v1/receivables/issue", issueBody.formatted(oldKey), bql)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PREVIEW_CHANGED"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM receivables", Integer.class));

        String refreshed = receivables("/preview", 1, bql).andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].apartmentCode").value("A101"))
                .andExpect(jsonPath("$.totalVndExact").value("140000"))
                .andExpect(jsonPath("$.skipped.length()").value(1))
                .andExpect(jsonPath("$.skipped[0].apartmentCode").value("A102"))
                .andReturn().getResponse().getContentAsString();
        String newKey = com.jayway.jsonpath.JsonPath.read(refreshed, "$.previewKey");
        assertNotEquals(oldKey, newKey);
        write("/api/v1/receivables/issue", issueBody.formatted(newKey), bql)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].amountVndExact").value("140000"));
    }

    @Test
    void meteredFeeNeedsReadingsAndLocksThemAfterIssue() throws Exception {
        String auth = bearer(2, "bm_kt", "ACCOUNTANT");
        readings("{\"readings\":[{\"apartmentId\":101,\"quantity\":\"120.5\"},{\"apartmentId\":102,\"quantity\":\"0\"}]}", auth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].quantity").value("120.5"))
                .andExpect(jsonPath("$[2].quantity").doesNotExist());
        receivables("/preview", 3, auth).andExpect(status().isOk())
                .andExpect(jsonPath("$.issues[0].apartmentCode").value("A103"))
                .andExpect(jsonPath("$.skipped[0].apartmentCode").value("A102"));
        receivables("/issue", 3, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_RECEIVABLES"));
        readings("{\"readings\":[{\"apartmentId\":103,\"quantity\":\"10\"},{\"apartmentId\":101,\"quantity\":\"100.25\"}]}", auth)
                .andExpect(status().isOk());
        receivables("/issue", 3, auth).andExpect(status().isCreated())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].amountVnd").value(350875))
                .andExpect(jsonPath("$[1].amountVnd").value(35000));
        assertEquals(new BigDecimal("100.25"), jdbc.queryForObject(
                "SELECT quantity FROM receivables WHERE apartment_id=101", BigDecimal.class));
        readings("{\"readings\":[{\"apartmentId\":103,\"quantity\":\"11\"}]}", auth)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ALREADY_ISSUED"));
    }

    @Test
    void readingValidationAndScopeEditsKeepReadings() throws Exception {
        String bql = bearer(1, "bm_bql", "BQL");
        readings("{\"readings\":[{\"apartmentId\":101,\"quantity\":\"-1\"}]}", bql).andExpect(status().isBadRequest());
        readings("{\"readings\":[{\"apartmentId\":101,\"quantity\":\"1.234\"}]}", bql).andExpect(status().isBadRequest());
        readings("{\"readings\":[{\"apartmentId\":999,\"quantity\":\"1\"}]}", bql).andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/billing/periods/1/fees/1/readings").header("Authorization", bql)
                .contentType(MediaType.APPLICATION_JSON).content("{\"readings\":[{\"apartmentId\":101,\"quantity\":\"1\"}]}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("NOT_METERED_FEE"));
        readings("{\"readings\":[{\"apartmentId\":101,\"quantity\":\"5\"},{\"apartmentId\":102,\"quantity\":\"6\"}]}", bql)
                .andExpect(status().isOk());
        String period = mvc.perform(get("/api/v1/billing/periods/1").header("Authorization", bql))
                .andReturn().getResponse().getContentAsString();
        String version = com.jayway.jsonpath.JsonPath.read(period, "$.scopeVersion");
        String scopeBody = """
                {"scopeVersion":"%s","version":0,"fees":[{"feeTypeId":3,"apartmentIds":[101]}]%s}
                """;
        mvc.perform(patch("/api/v1/billing/periods/1/scope").header("Authorization", bql)
                .contentType(MediaType.APPLICATION_JSON).content(scopeBody.formatted(version, "")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("READING_REMOVAL_CONFIRMATION_REQUIRED"))
                .andExpect(jsonPath("$.readingRemovalCount").value(1));
        assertEquals(new BigDecimal("6.00"), jdbc.queryForObject(
                "SELECT quantity FROM utility_readings WHERE apartment_id=102", BigDecimal.class));
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM utility_readings", Integer.class));

        String accountant = bearer(2, "bm_kt", "ACCOUNTANT");
        readings("{\"readings\":[{\"apartmentId\":103,\"quantity\":\"7\"}]}", accountant)
                .andExpect(status().isOk());
        mvc.perform(patch("/api/v1/billing/periods/1/scope").header("Authorization", bql)
                .contentType(MediaType.APPLICATION_JSON)
                .content(scopeBody.formatted(version, ",\"confirmedReadingRemovalCount\":1")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("READING_REMOVAL_CONFIRMATION_REQUIRED"))
                .andExpect(jsonPath("$.readingRemovalCount").value(2));
        assertEquals(3, jdbc.queryForObject("SELECT COUNT(*) FROM utility_readings", Integer.class));
        mvc.perform(get("/api/v1/billing/periods/1").header("Authorization", bql))
                .andExpect(status().isOk()).andExpect(jsonPath("$.scopeVersion").value(version));

        mvc.perform(patch("/api/v1/billing/periods/1/scope").header("Authorization", bql)
                .contentType(MediaType.APPLICATION_JSON)
                .content(scopeBody.formatted(version, ",\"confirmedReadingRemovalCount\":2")))
                .andExpect(status().isOk());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM utility_readings", Integer.class));
        assertEquals(new BigDecimal("5.00"), jdbc.queryForObject(
                "SELECT quantity FROM utility_readings WHERE apartment_id=101", BigDecimal.class));
    }

    @Test
    void oversizedMeteredAmountIsAnIssueBeforeIssuing() throws Exception {
        String auth = bearer(2, "bm_kt", "ACCOUNTANT");
        jdbc.update("UPDATE fee_rates SET unit_price_vnd=999999999999 WHERE fee_type_id=3");
        readings("""
                {"readings":[{"apartmentId":101,"quantity":"1"},
                             {"apartmentId":102,"quantity":"1000001"},
                             {"apartmentId":103,"quantity":"0"}]}
                """, auth).andExpect(status().isOk());
        receivables("/preview", 3, auth).andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.issues[0].apartmentCode").value("A102"))
                .andExpect(jsonPath("$.issues[0].field").value("amountVnd"));
        receivables("/issue", 3, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_RECEIVABLES"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM receivables", Integer.class));
    }

    @Test
    void donationCampaignRejectsInvalidDatesBeforeInsert() throws Exception {
        String bql = bearer(1, "bm_bql", "BQL");
        String path = "/api/v1/donations/campaigns";
        for (String date : List.of("+10000-01-01", "-0001-01-01", "0000-01-01", "0999-12-31",
                "+02026-01-01", "2026-02-29")) {
            write(path, """
                    {"code":"QUY","name":"Quỹ","startsOn":"%s"}
                    """.formatted(date), bql)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                    .andExpect(jsonPath("$.field").value("startsOn"));
        }
        write(path, """
                {"code":"QUY","name":"Quỹ","startsOn":"2026-01-01","endsOn":"+10000-01-01"}
                """, bql)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.field").value("endsOn"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM donation_campaigns", Integer.class));

        write(path, """
                {"code":"QUY","name":"Quỹ","startsOn":"1000-01-01","endsOn":"9999-12-31"}
                """, bql)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.startsOn").value("1000-01-01"))
                .andExpect(jsonPath("$.endsOn").value("9999-12-31"));
    }

    @Test
    void donationCampaignLifecycle() throws Exception {
        String bql = bearer(1, "bm_bql", "BQL");
        String accountant = bearer(2, "bm_kt", "ACCOUNTANT");
        String created = write("/api/v1/donations/campaigns",
                "{\"code\":\"quy-bao-lu\",\"name\":\"Ủng hộ bão lũ\",\"startsOn\":\"2026-12-01\"}", bql)
                .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value("QUY-BAO-LU"))
                .andReturn().getResponse().getContentAsString();
        int id = com.jayway.jsonpath.JsonPath.read(created, "$.id");
        write("/api/v1/donations/campaigns", "{\"code\":\"QUY-BAO-LU\",\"name\":\"Trùng\",\"startsOn\":\"2026-12-01\"}", bql)
                .andExpect(status().isConflict());
        String path = "/api/v1/donations/campaigns/" + id + "/donations";
        String donation = "{\"apartmentId\":101,\"amountVndExact\":\"500000\",\"paymentMethod\":\"CASH\","
                + "\"contributorName\":\"Hộ A101\",\"clientRequestId\":\"don-1\"}";
        write(path, donation, bql).andExpect(status().isForbidden());
        write(path, donation, accountant).andExpect(status().isCreated())
                .andExpect(jsonPath("$.amountVndExact").value("500000"));
        write(path, donation, accountant).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_REQUEST"));
        write(path, donation.replace("don-1", "don-2").replace("500000", "0"), accountant)
                .andExpect(status().isBadRequest());
        write(path, donation.replace("don-1", "don-3").replace("101", "102"), accountant).andExpect(status().isCreated());
        mvc.perform(get("/api/v1/donations/campaigns").header("Authorization", accountant))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].totalVndExact").value("1000000"))
                .andExpect(jsonPath("$[0].apartmentCount").value(2));
        write("/api/v1/donations/campaigns/" + id + "/close", "{}", bql).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
        write(path, donation.replace("don-1", "don-4"), accountant).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CAMPAIGN_CLOSED"));
    }

    @Test
    void donationOutsideCampaignDatesIsRejected() throws Exception {
        String bql = bearer(1, "bm_bql", "BQL");
        String accountant = bearer(2, "bm_kt", "ACCOUNTANT");
        var today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        String donation = "{\"apartmentId\":101,\"amountVndExact\":\"500000\",\"paymentMethod\":\"CASH\","
                + "\"clientRequestId\":\"don-date\"}";
        String future = campaignPath("SAP-MO", today.plusDays(1), today.plusDays(9), bql);
        write(future, donation, accountant).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CAMPAIGN_NOT_STARTED"));
        String past = campaignPath("QUA-HAN", today.minusDays(9), today.minusDays(1), bql);
        write(past, donation, accountant).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CAMPAIGN_ENDED"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM donations", Integer.class));
        String lastDay = campaignPath("NGAY-CUOI", today, today, bql);
        write(lastDay, donation, accountant).andExpect(status().isCreated());
        jdbc.update("UPDATE donation_campaigns SET starts_on = ?, ends_on = ? WHERE code = 'NGAY-CUOI'",
                today.minusDays(2), today.minusDays(1));
        write(lastDay, donation, accountant).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_REQUEST"));
    }

    private String campaignPath(String code, java.time.LocalDate from, java.time.LocalDate to, String auth) throws Exception {
        String created = write("/api/v1/donations/campaigns", "{\"code\":\"" + code + "\",\"name\":\"Quỹ\",\"startsOn\":\""
                + from + "\",\"endsOn\":\"" + to + "\"}", auth)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return "/api/v1/donations/campaigns/" + com.jayway.jsonpath.JsonPath.read(created, "$.id") + "/donations";
    }

    @Test
    void periodTooFarInTheFutureIsRejected() throws Exception {
        String bql = bearer(1, "bm_bql", "BQL");
        var limit = java.time.YearMonth.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh")).plusMonths(12);
        period(limit.plusMonths(1), bql).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("periodCode"));
        period(java.time.YearMonth.of(6218, 8), bql).andExpect(status().isBadRequest());
        period(limit, bql).andExpect(status().isCreated());
    }

    private ResultActions period(java.time.YearMonth month, String auth) throws Exception {
        return write("/api/v1/billing/periods", "{\"periodCode\":\"" + month + "\",\"startsOn\":\"" + month.atDay(1)
                + "\",\"endsBefore\":\"" + month.plusMonths(1).atDay(1)
                + "\",\"fees\":[{\"feeTypeId\":1,\"apartmentIds\":[101]}]}", auth);
    }

    private ResultActions receivables(String path, long feeTypeId, String auth) throws Exception {
        return write("/api/v1/receivables" + path, "{\"periodId\":1,\"feeTypeId\":" + feeTypeId + "}", auth);
    }

    private ResultActions readings(String body, String auth) throws Exception {
        return write("/api/v1/billing/periods/1/fees/3/readings", body, auth);
    }

    private ResultActions write(String path, String body, String auth) throws Exception {
        MockHttpServletRequestBuilder request = post(path).contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", auth).content(body);
        return mvc.perform(request);
    }

    private String bearer(long id, String username, String role) {
        var version = jdbc.queryForObject("SELECT session_changed_at FROM app_users WHERE id=?", LocalDateTime.class, id);
        return "Bearer " + tokens.issue(new UserDto(id, username, role), version).value();
    }
}
