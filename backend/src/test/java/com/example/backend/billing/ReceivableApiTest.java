package com.example.backend.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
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
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:sprint2;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ReceivableApiTest {
    private static final String ROOT = "/api/v1/receivables";
    private static final String PERIOD = "/api/v1/billing/periods/1";
    private static final String DEMO = "{\"periodId\":1,\"feeTypeId\":1}";

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;
    @Autowired TokenStore tokens;

    @BeforeAll
    void migrate() {
        var migration = new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql"));
        // Ràng buộc snapshot bản H2 (HT3.02) và phần thu phí của migration 13 (HT3.12).
        new ResourceDatabasePopulator(migration, new ClassPathResource("h2/v2-row-version.sql"), new FileSystemResource(Path.of("..", "database", "12_ht3_bluemoon_tables.sql")),
                new ClassPathResource("h2/ht3-billing-alter.sql")).execute(dataSource);
        jdbc.execute("ALTER TABLE billing_periods ADD closed_at_utc DATETIME(6)");
        jdbc.execute("ALTER TABLE billing_periods ADD closed_by BIGINT REFERENCES app_users(id)");
    }

    @BeforeEach
    void seed() {
        for (String table : List.of("receivables", "billing_targets", "billing_period_fees", "billing_periods",
                "fee_rates", "fee_types", "app_users", "apartments")) {
            jdbc.update("DELETE FROM " + table);
        }
        jdbc.update("INSERT INTO apartments (id,code,area_m2) VALUES (101,'A101',70),(102,'A102',62.50)");
        jdbc.update("INSERT INTO app_users (id,username,password_hash,role_code) VALUES "
                + "(1,'bql','unused','BQL'),(2,'accountant','unused','ACCOUNTANT'),(3,'restricted','unused','OTHER')");
        jdbc.update("INSERT INTO fee_types (id,code,name,calculation_method) VALUES "
                + "(1,'DEMO-AREA','Area','per_m2'),(2,'DEMO-FIXED','Fixed','fixed')");
        jdbc.update("INSERT INTO fee_rates (id,fee_type_id,unit_price_vnd,effective_from) VALUES "
                + "(1,1,7000,'2000-01-01'),(2,2,120000,'2000-01-01')");
        jdbc.update("INSERT INTO billing_periods (id,period_code,starts_on,ends_before,status) VALUES "
                + "(1,'2026-10','2026-10-01','2026-11-01','OPEN'),(2,'2026-11','2026-11-01','2026-12-01','OPEN')");
        jdbc.update("INSERT INTO billing_period_fees VALUES (1,1),(1,2),(2,1)");
        jdbc.update("INSERT INTO billing_targets VALUES (1,1,101),(1,1,102),(1,2,101),(2,1,101)");
    }

    @Test
    void tc203A101PreviewIssueAndStoredSnapshot() throws Exception {
        String auth = bearer(2, "accountant", "ACCOUNTANT");
        call("/preview", DEMO, auth).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].apartmentCode").value("A101"))
                .andExpect(jsonPath("$.items[0].areaM2").value(70))
                .andExpect(jsonPath("$.items[0].amountVnd").value(490000))
                .andExpect(jsonPath("$.items[1].amountVnd").value(437500))
                .andExpect(jsonPath("$.issues").isEmpty())
                .andExpect(jsonPath("$.totalVnd").value(927500));
        assertEquals(0, count());
        call("/issue", DEMO, auth).andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].apartmentId").value(101))
                .andExpect(jsonPath("$[0].periodCode").value("2026-10"))
                .andExpect(jsonPath("$[0].feeCode").value("DEMO-AREA"))
                .andExpect(jsonPath("$[0].issuedBy").value(2))
                .andExpect(jsonPath("$[0].issuedAt").isString())
                .andExpect(jsonPath("$[0].status").value("UNPAID"));
        assertEquals(2, count());
        assertEquals(new BigDecimal("490000"), jdbc.queryForObject(
                "SELECT amount_vnd FROM receivables WHERE apartment_id=101", BigDecimal.class));
        jdbc.update("UPDATE apartments SET area_m2=72 WHERE id=101");
        jdbc.update("UPDATE fee_rates SET unit_price_vnd=8000 WHERE id=1");
        mvc.perform(get(ROOT).param("periodId", "1").header("Authorization", auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].areaM2").value(70))
                .andExpect(jsonPath("$[0].unitPriceVnd").value(7000))
                .andExpect(jsonPath("$[0].amountVnd").value(490000));
        mvc.perform(get(ROOT).param("periodId", "2").header("Authorization", auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void tc204RepeatReturnsConflictAndKeepsOriginalRows() throws Exception {
        String auth = bearer(1, "bql", "BQL");
        call("/issue", DEMO, auth).andExpect(status().isCreated());
        var initialRows = jdbc.queryForList("SELECT * FROM receivables ORDER BY id");
        call("/issue", DEMO, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_ISSUED"));
        assertEquals(initialRows, jdbc.queryForList("SELECT * FROM receivables ORDER BY id"));
        call("/issue", "{\"periodId\":2,\"feeTypeId\":1}", auth).andExpect(status().isCreated());
        assertEquals(3, count());
    }

    @Test
    void closePeriodChecksTheConfirmedUnissuedFees() throws Exception {
        String bql = bearer(1, "bql", "BQL");
        String accountant = bearer(2, "accountant", "ACCOUNTANT");
        String close = PERIOD + "/close";
        jdbc.update("INSERT INTO fee_types (id,code,name,calculation_method,active) VALUES "
                + "(3,'STOPPED','Stopped','fixed',false),(4,'EMPTY','Empty','fixed',true)");
        jdbc.update("INSERT INTO billing_period_fees VALUES (1,3),(1,4)");
        jdbc.update("INSERT INTO billing_targets VALUES (1,3,101)");
        call("/issue", "{\"periodId\":2,\"feeTypeId\":1}", accountant).andExpect(status().isCreated());

        mvc.perform(post(close).header("Authorization", accountant).contentType(MediaType.APPLICATION_JSON)
                .content("{\"unissuedFeeIds\":[1,2]}")).andExpect(status().isForbidden());
        mvc.perform(post(close).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                .content("{\"unissuedFeeIds\":[1,3]}")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PERIOD_CLOSE_PREVIEW_CHANGED"));

        call("/issue", DEMO, accountant).andExpect(status().isCreated());
        mvc.perform(post(close).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                .content("{\"unissuedFeeIds\":[1,2]}")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PERIOD_CLOSE_PREVIEW_CHANGED"));
        mvc.perform(get(PERIOD).header("Authorization", bql)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"));

        mvc.perform(post(close).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                .content("{\"unissuedFeeIds\":[2]}")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
        assertEquals(3, count());
    }

    @Test
    void tc205ConcurrentRequestsAndDatabaseUniqueness() throws Exception {
        String bql = bearer(1, "bql", "BQL");
        String accountant = bearer(2, "accountant", "ACCOUNTANT");
        var barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return call("/issue", DEMO, bql).andReturn().getResponse().getStatus();
            });
            var second = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return call("/issue", DEMO, accountant).andReturn().getResponse().getStatus();
            });
            assertEquals(List.of(201, 409), List.of(first.get(15, TimeUnit.SECONDS),
                    second.get(15, TimeUnit.SECONDS)).stream().sorted().toList());
        }
        assertEquals(2, count());
        assertThrows(DuplicateKeyException.class, () -> jdbc.update("""
                INSERT INTO receivables (billing_period_id,fee_type_id,apartment_id,fee_rate_id,calculation_method,
                  area_m2,unit_price_vnd,amount_vnd,issued_at_utc,issued_by,status)
                SELECT billing_period_id,fee_type_id,apartment_id,fee_rate_id,calculation_method,
                  area_m2,unit_price_vnd,amount_vnd,issued_at_utc,issued_by,status
                FROM receivables WHERE apartment_id = 101
                """));
        assertEquals(2, count());
    }

    @Test
    void tc206RolesAllowedAndMissingOrUnauthorizedRoleDenied() throws Exception {
        mvc.perform(post(ROOT + "/issue").contentType(MediaType.APPLICATION_JSON).content(DEMO))
                .andExpect(status().isUnauthorized());
        call("/issue", DEMO, bearer(3, "restricted", "OTHER")).andExpect(status().isForbidden());
        assertEquals(0, count());
        call("/issue", DEMO, bearer(1, "bql", "BQL")).andExpect(status().isCreated());
        call("/issue", "{\"periodId\":1,\"feeTypeId\":2}", bearer(2, "accountant", "ACCOUNTANT"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$[0].amountVnd").value(120000))
                .andExpect(jsonPath("$[0].areaM2").doesNotExist());
        assertEquals(3, count());
    }

    @Test
    void tc207InvalidSelectionOrFeeStateLeavesDataUnchanged() throws Exception {
        String auth = bearer(1, "bql", "BQL");
        call("/issue", "{\"periodId\":0}", auth).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("periodId"));
        call("/issue", "{\"periodId\":1}", auth).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("feeTypeId"));
        call("/issue", "{\"periodId\":2,\"feeTypeId\":2}", auth).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("PERIOD_FEE_NOT_FOUND"));
        jdbc.update("UPDATE billing_periods SET status='CLOSED' WHERE id=1");
        call("/issue", DEMO, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PERIOD_CLOSED"));
        jdbc.update("UPDATE billing_periods SET status='OPEN' WHERE id=1");
        jdbc.update("UPDATE fee_types SET active=false WHERE id=1");
        call("/issue", DEMO, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOT_ISSUABLE"));
        jdbc.update("UPDATE fee_types SET active=true WHERE id=1");
        jdbc.update("DELETE FROM billing_targets WHERE billing_period_id=1 AND fee_type_id=1");
        call("/issue", DEMO, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NO_BILLING_TARGETS"));
        mvc.perform(get(ROOT).param("periodId", "999").header("Authorization", auth))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("PERIOD_NOT_FOUND"));
        assertEquals(0, count());
    }

    @Test
    void tc208MissingOrAmbiguousRateLeavesDataUnchanged() throws Exception {
        String auth = bearer(1, "bql", "BQL");
        jdbc.update("UPDATE fee_rates SET effective_to='2000-02-01' WHERE id=1");
        call("/issue", DEMO, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RATE_NOT_EFFECTIVE"));
        jdbc.update("UPDATE fee_rates SET effective_to=NULL WHERE id=1");
        jdbc.update("INSERT INTO fee_rates VALUES (3,1,8000,'2001-01-01',NULL)");
        call("/issue", DEMO, auth).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RATE_AMBIGUOUS"));
        assertEquals(0, count());
    }

    @Test
    void previewAndIssueUseTheSameRoundedAmount() throws Exception {
        String auth = bearer(1, "bql", "BQL");
        jdbc.update("UPDATE fee_rates SET unit_price_vnd=7001 WHERE id=1");
        call("/preview", DEMO, auth).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].apartmentCode").value("A101"))
                .andExpect(jsonPath("$.items[1].apartmentCode").value("A102"))
                .andExpect(jsonPath("$.items[1].amountVnd").value(437563));
        call("/issue", DEMO, auth).andExpect(status().isCreated())
                .andExpect(jsonPath("$[1].amountVndExact").value("437563"));
        assertEquals(2, count());
    }

    @Test
    void tc210ApartmentReferencedByBillingCannotBeDeleted() throws Exception {
        mvc.perform(delete("/api/v1/apartments/101").header("Authorization", bearer(1, "bql", "BQL")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("APARTMENT_HAS_BILLING_TARGETS"));
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM apartments", Integer.class));
    }

    @Test
    void tc211FeeCatalogPersistsAndValidatesIdentityAndMethod() throws Exception {
        String url = "/api/v1/billing/fees";
        String bql = bearer(1, "bql", "BQL");
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"code":"s2-demo","name":"Demo","active":true}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("calculationMethod"));
        String input = """
                {"code":"s2-demo","name":"Phí thử","calculationMethod":"per_m2","active":true}
                """;
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value("S2-DEMO"));
        long id = jdbc.queryForObject("SELECT id FROM fee_types WHERE code='S2-DEMO'", Long.class);
        mvc.perform(patch(url + "/" + id)
                        .header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                        .content(withVersion(input.replace("Phí thử", "Tên đã cập nhật"), 0)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Tên đã cập nhật"))
                .andExpect(jsonPath("$.version").value(1));
        mvc.perform(get(url).header("Authorization", bearer(2, "accountant", "ACCOUNTANT")))
                .andExpect(status().isOk()).andExpect(jsonPath("$[2].name").value("Tên đã cập nhật"))
                .andExpect(jsonPath("$[2].calculationMethod").value("per_m2"));
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.field").value("code"));
        mvc.perform(patch(url + "/1")
                        .header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                        .content(withVersion(input.replace("s2-demo", "DEMO-AREA").replace("per_m2", "fixed"), 0)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("FEE_METHOD_LOCKED"));
        assertEquals(3, jdbc.queryForObject("SELECT COUNT(*) FROM fee_types", Integer.class));
    }

    @Test
    void tc212RateRangesValidateAndSnapshotSurvivesChanges() throws Exception {
        String url = "/api/v1/billing/fees/1/rates";
        String bql = bearer(1, "bql", "BQL");
        call("/issue", DEMO, bql).andExpect(status().isCreated());
        mvc.perform(patch(url + "/1").header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unitPriceVnd\":8000,\"effectiveFrom\":\"2000-01-01\",\"version\":0}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("RATE_ALREADY_USED"));
        mvc.perform(patch(url + "/1").header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"unitPriceVnd":7000,"effectiveFrom":"2000-01-01","effectiveTo":"2000-01-02","version":0}
                                """))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("RATE_ALREADY_USED"))
                .andExpect(jsonPath("$.field").value("effectiveTo"));
        String tomorrow = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(1).toString();
        mvc.perform(patch(url + "/1")
                        .header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"unitPriceVnd":7000,"effectiveFrom":"2000-01-01","effectiveTo":"%s","version":0}
                                """.formatted(tomorrow)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.feeVersion").value(1));
        for (String invalid : List.of(
                "{\"unitPriceVnd\":0,\"effectiveFrom\":\"2026-01-01\",\"version\":1}",
                "{\"unitPriceVnd\":7000,\"effectiveFrom\":\"2026-02-30\",\"version\":1}",
                "{\"unitPriceVnd\":7000,\"effectiveFrom\":\"2026-02-01\",\"effectiveTo\":\"2026-01-01\",\"version\":1}",
                "{\"unitPriceVnd\":7000,\"effectiveFrom\":\"2026-02-01\"}")) {
            mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(invalid))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").isString());
        }
        String input = "{\"unitPriceVnd\":8000,\"effectiveFrom\":\"" + tomorrow + "\",\"version\":1}";
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.feeVersion").value(2));
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON)
                        .content(input.replace(tomorrow, LocalDate.parse(tomorrow).plusDays(1).toString())
                                .replace("\"version\":1", "\"version\":2")))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("RATE_OVERLAP"));
        mvc.perform(get(url).header("Authorization", bearer(2, "accountant", "ACCOUNTANT")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].unitPriceVnd").value(8000));
        mvc.perform(get(ROOT).param("periodId", "1").header("Authorization", bql))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].unitPriceVnd").value(7000))
                .andExpect(jsonPath("$[0].amountVndExact").value("490000"));
    }

    @Test
    void tc213PeriodScopePersistsAndInvalidChangesRollBack() throws Exception {
        String url = "/api/v1/billing/periods";
        String bql = bearer(1, "bql", "BQL");
        String input = """
                {"periodCode":"2027-01","startsOn":"2027-01-01","endsBefore":"2027-02-01",
                 "fees":[{"feeTypeId":1,"apartmentIds":[101]},{"feeTypeId":2,"apartmentIds":[102]}]}
                """;
        for (String invalid : List.of(input.replace("2027-02-01", "2026-01-01"),
                input.replace("[102]", "[999999]"), input.replace("[102]", "[102,102]"),
                input.replace("[102]", "[102.5]"))) {
            mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(invalid))
                    .andExpect(status().isBadRequest());
        }
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM billing_periods", Integer.class));
        assertEquals(4, jdbc.queryForObject("SELECT COUNT(*) FROM billing_targets", Integer.class));
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.periodCode").value("2027-01"))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.fees[0].targets[0].code").value("A101"))
                .andExpect(jsonPath("$.fees[1].targets[0].code").value("A102"));
        long id = jdbc.queryForObject("SELECT id FROM billing_periods WHERE period_code='2027-01'", Long.class);
        mvc.perform(get(url + "/" + id).header("Authorization", bearer(2, "accountant", "ACCOUNTANT")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.periodCode").value("2027-01"));
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PERIOD_EXISTS"));
        assertEquals(3, jdbc.queryForObject("SELECT COUNT(*) FROM billing_periods", Integer.class));
    }

    @Test
    void tc214AccountantMayReadButCannotWriteConfiguration() throws Exception {
        String root = "/api/v1/billing";
        String accountant = bearer(2, "accountant", "ACCOUNTANT");
        String other = bearer(3, "restricted", "OTHER");
        for (String path : List.of("/fees", "/fees/1/rates", "/periods", "/periods/1")) {
            mvc.perform(get(root + path).header("Authorization", accountant)).andExpect(status().isOk());
            mvc.perform(get(root + path).header("Authorization", other)).andExpect(status().isForbidden());
            mvc.perform(get(root + path)).andExpect(status().isUnauthorized());
        }
        for (String path : List.of("/fees", "/fees/1/rates", "/periods")) {
            mvc.perform(post(root + path).header("Authorization", accountant)
                            .contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden());
        }
        for (String path : List.of("/fees/1", "/fees/1/rates/1")) {
            mvc.perform(patch(root + path)
                            .header("Authorization", accountant).contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden());
        }
        for (String table : List.of("fee_types", "fee_rates", "billing_periods")) {
            assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Integer.class));
        }
        assertEquals("Area", jdbc.queryForObject("SELECT name FROM fee_types WHERE id=1", String.class));
        assertEquals(new BigDecimal("7000"), jdbc.queryForObject("SELECT unit_price_vnd FROM fee_rates WHERE id=1", BigDecimal.class));
    }

    @Test
    void tc215RejectsAnOutdatedConfirmationAndAcceptsFreshPreview() throws Exception {
        String bql = bearer(1, "bql", "BQL");
        var first = call("/preview", DEMO, bql).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVndExact").value("927500"))
                .andReturn().getResponse().getContentAsString();
        var previewKey = com.jayway.jsonpath.JsonPath.<String>read(first, "$.previewKey");
        jdbc.update("UPDATE fee_rates SET unit_price_vnd=8000 WHERE id=1");
        call("/issue", "{\"periodId\":1,\"feeTypeId\":1,\"previewKey\":\"" + previewKey + "\"}", bql)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PREVIEW_CHANGED"));
        assertEquals(0, count());
        var fresh = call("/preview", DEMO, bql).andExpect(jsonPath("$.items[0].amountVndExact").value("560000"))
                .andReturn().getResponse().getContentAsString();
        var freshKey = com.jayway.jsonpath.JsonPath.<String>read(fresh, "$.previewKey");
        call("/issue", "{\"periodId\":1,\"feeTypeId\":1,\"previewKey\":\"" + freshKey + "\"}", bql)
                .andExpect(status().isCreated()).andExpect(jsonPath("$[0].amountVndExact").value("560000"));
    }

    @Test
    void periodScopeUpdateIsVersionedAndInvalidatesAChangedPreview() throws Exception {
        String bql = bearer(1, "bql", "BQL");
        String accountant = bearer(2, "accountant", "ACCOUNTANT");
        String version = scopeVersion(bql);
        String preview = call("/preview", DEMO, accountant).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String key = com.jayway.jsonpath.JsonPath.read(preview, "$.previewKey");
        String input = scopeInput(version, 102);

        editScope(input, accountant).andExpect(status().isForbidden());
        editScope(scopeInput(version, 999_999), bql).andExpect(status().isBadRequest());
        assertEquals(version, scopeVersion(bql));
        editScope(input, bql).andExpect(status().isOk())
                .andExpect(jsonPath("$.startsOn").value("2026-10-01"))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.fees.length()").value(1))
                .andExpect(jsonPath("$.fees[0].targets.length()").value(1))
                .andExpect(jsonPath("$.fees[0].targets[0].code").value("A102"));
        editScope(scopeInput(version, 101), bql).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STALE_DATA"));
        editScope(scopeInput(version, 101, 1), bql).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PERIOD_SCOPE_CHANGED"));
        call("/issue", "{\"periodId\":1,\"feeTypeId\":1,\"previewKey\":\"" + key + "\"}", accountant)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PREVIEW_CHANGED"));
        call("/preview", DEMO, accountant).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].apartmentCode").value("A102"))
                .andExpect(jsonPath("$.items.length()").value(1));
        assertEquals(0, count());
    }

    @Test
    void staleRateFormCannotOverwriteASavedPrice() throws Exception {
        // CX-5-01 · QĐ-V2-07: two BQL tabs open the rate form of fee 1 at version 0.
        String first = bearer(1, "bql", "BQL");
        String second = bearer(1, "bql", "BQL");
        String url = "/api/v1/billing/fees/1/rates/1";
        mvc.perform(patch(url).header("Authorization", first).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unitPriceVnd\":9000,\"effectiveFrom\":\"2000-01-01\",\"version\":0}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.unitPriceVnd").value(9000))
                .andExpect(jsonPath("$.feeVersion").value(1));
        mvc.perform(patch(url).header("Authorization", second).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unitPriceVnd\":7000,\"effectiveFrom\":\"2000-01-01\",\"version\":0}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_DATA"))
                .andExpect(jsonPath("$.message").value("Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu."));
        assertEquals(new BigDecimal("9000"), jdbc.queryForObject("SELECT unit_price_vnd FROM fee_rates WHERE id=1", BigDecimal.class));
        assertEquals(1, jdbc.queryForObject("SELECT version FROM fee_types WHERE id=1", Integer.class));
        // Saving the same price again matches the version and leaves it unchanged.
        mvc.perform(patch(url).header("Authorization", second).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unitPriceVnd\":9000,\"effectiveFrom\":\"2000-01-01\",\"version\":1}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.feeVersion").value(1));
    }

    @Test
    void aRateCannotBeAddedAfterTheMethodChangedInAnotherSession() throws Exception {
        // CX-12-01 · QĐ-V2-07: a price typed for "per m²" must not be stored after the fee became "fixed".
        String first = bearer(1, "bql", "BQL");
        String second = bearer(1, "bql", "BQL");
        String created = mvc.perform(post("/api/v1/billing/fees").header("Authorization", first)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"E05\",\"name\":\"Phí thử\",\"calculationMethod\":\"per_m2\",\"active\":true}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.version").value(0))
                .andReturn().getResponse().getContentAsString();
        int id = com.jayway.jsonpath.JsonPath.read(created, "$.id");
        mvc.perform(patch("/api/v1/billing/fees/" + id).header("Authorization", first)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"E05\",\"name\":\"Phí thử\",\"calculationMethod\":\"fixed\",\"active\":true,\"version\":0}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        mvc.perform(post("/api/v1/billing/fees/" + id + "/rates").header("Authorization", second)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unitPriceVnd\":7000,\"effectiveFrom\":\"2026-01-01\",\"version\":0}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_DATA"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM fee_rates WHERE fee_type_id=?", Integer.class, id));
        // A stale fee form is refused too, and an unchanged save keeps the version.
        mvc.perform(patch("/api/v1/billing/fees/" + id).header("Authorization", second)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"E05\",\"name\":\"Tên cũ\",\"calculationMethod\":\"per_m2\",\"active\":true,\"version\":0}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_DATA"));
        mvc.perform(patch("/api/v1/billing/fees/" + id).header("Authorization", second)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"E05\",\"name\":\"Phí thử\",\"calculationMethod\":\"fixed\",\"active\":true,\"version\":1}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        for (String version : List.of("", ",\"version\":\"1\"", ",\"version\":-1", ",\"version\":1.5")) {
            mvc.perform(patch("/api/v1/billing/fees/" + id).header("Authorization", second)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"code\":\"E05\",\"name\":\"X\",\"calculationMethod\":\"fixed\",\"active\":true" + version + "}"))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("version"));
        }
        assertEquals("Phí thử", jdbc.queryForObject("SELECT name FROM fee_types WHERE id=?", String.class, id));
    }

    @Test
    void staleScopeFormCannotOverwriteASavedScope() throws Exception {
        // QĐ-V2-07: two BQL sessions open the scope of period 1 at version 0.
        String first = bearer(1, "bql", "BQL");
        String second = bearer(1, "bql", "BQL");
        String scope = scopeVersion(first);
        mvc.perform(get(PERIOD).header("Authorization", second)).andExpect(jsonPath("$.version").value(0));
        editScope(scopeInput(scope, 102), first).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        editScope(scopeInput(scope, 101), second).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STALE_DATA"));
        String reloaded = scopeVersion(second);
        // Saving the stored scope again changes nothing and keeps the version.
        editScope(scopeInput(reloaded, 102, 1), second).andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1)).andExpect(jsonPath("$.scopeVersion").value(reloaded));
        mvc.perform(patch(PERIOD + "/scope").contentType(MediaType.APPLICATION_JSON).header("Authorization", second)
                        .content("{\"scopeVersion\":\"" + reloaded + "\",\"fees\":[{\"feeTypeId\":1,\"apartmentIds\":[101]}]}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("version"));
        assertEquals(reloaded, scopeVersion(second));
    }

    @Test
    void closedOrPartiallyIssuedPeriodsLockTheWholeScope() throws Exception {
        String bql = bearer(1, "bql", "BQL");
        String version = scopeVersion(bql);
        String input = scopeInput(version, 102);
        jdbc.update("UPDATE billing_periods SET status='CLOSED' WHERE id=1");
        editScope(input, bql).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PERIOD_CLOSED"));
        jdbc.update("UPDATE billing_periods SET status='OPEN' WHERE id=1");
        call("/issue", "{\"periodId\":1,\"feeTypeId\":2}", bql).andExpect(status().isCreated());
        editScope(input, bql).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PERIOD_SCOPE_LOCKED"));
        assertEquals(version, scopeVersion(bql));
        assertEquals(1, count());
    }

    @Test
    void scopeUpdateAndIssueCannotBothSucceedAgainstAnUnchangedPreview() throws Exception {
        String bql = bearer(1, "bql", "BQL");
        String accountant = bearer(2, "accountant", "ACCOUNTANT");
        String scope = scopeInput(scopeVersion(bql), 102);
        String preview = call("/preview", DEMO, accountant).andReturn().getResponse().getContentAsString();
        String key = com.jayway.jsonpath.JsonPath.read(preview, "$.previewKey");
        String issue = "{\"periodId\":1,\"feeTypeId\":1,\"previewKey\":\"" + key + "\"}";
        var barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var edit = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return editScope(scope, bql).andReturn().getResponse().getStatus();
            });
            var publish = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return call("/issue", issue, accountant).andReturn().getResponse().getStatus();
            });
            int editStatus = edit.get(15, TimeUnit.SECONDS);
            if (editStatus == 200) {
                assertEquals(409, publish.get(15, TimeUnit.SECONDS));
                assertEquals(0, count());
            } else {
                assertEquals(409, editStatus);
                assertEquals(201, publish.get(15, TimeUnit.SECONDS));
                assertEquals(2, count());
            }
        }
    }

    private String scopeVersion(String auth) throws Exception {
        String period = mvc.perform(get(PERIOD).header("Authorization", auth)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(period, "$.scopeVersion");
    }

    private static String scopeInput(String version, long apartmentId) {
        return scopeInput(version, apartmentId, 0);
    }

    private static String scopeInput(String version, long apartmentId, int rowVersion) {
        return """
                {"scopeVersion":"%s","version":%d,"fees":[{"feeTypeId":1,"apartmentIds":[%d]}]}
                """.formatted(version, rowVersion, apartmentId);
    }

    private static String withVersion(String json, int version) {
        String trimmed = json.strip();
        return trimmed.substring(0, trimmed.length() - 1) + ",\"version\":" + version + "}";
    }

    private ResultActions editScope(String body, String auth) throws Exception {
        return mvc.perform(patch(PERIOD + "/scope").contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", auth).content(body));
    }

    private ResultActions call(String path, String body, String auth) throws Exception {
        MockHttpServletRequestBuilder request = post(ROOT + path).contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", auth).content(body);
        return mvc.perform(request);
    }

    private String bearer(long id, String username, String role) {
        var version = jdbc.queryForObject("SELECT session_changed_at FROM app_users WHERE id=?", LocalDateTime.class, id);
        return "Bearer " + tokens.issue(new UserDto(id, username, role), version).value();
    }

    private int count() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM receivables", Integer.class);
    }
}
