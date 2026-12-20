package com.example.backend.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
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
import org.springframework.jdbc.core.PreparedStatementCreator;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:payment-write;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PaymentWriteApiTest {
    private static final String URL = "/api/v1/receivables/{id}/payments";

    @Autowired MockMvc mvc;
    @Autowired DataSource dataSource;
    @Autowired TokenStore tokens;
    @MockitoSpyBean JdbcTemplate jdbc;

    @BeforeAll
    void migrate() {
        new ResourceDatabasePopulator(new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new ClassPathResource("h2/ht3-billing-alter.sql")).execute(dataSource);
        jdbc.execute("ALTER TABLE billing_periods ADD closed_at_utc DATETIME(6)");
        jdbc.execute("ALTER TABLE billing_periods ADD closed_by BIGINT REFERENCES app_users(id)");
        // H2 test shape of migration 08. MySQL collation and grants are verified separately.
        jdbc.execute("""
                CREATE TABLE receivable_payments (
                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    receivable_id BIGINT NOT NULL REFERENCES receivables(id),
                    receipt_code VARCHAR(64) NOT NULL UNIQUE,
                    amount_vnd DECIMAL(18,0) NOT NULL CHECK (amount_vnd > 0),
                    paid_after_vnd DECIMAL(18,0) NOT NULL CHECK (paid_after_vnd >= amount_vnd),
                    client_request_id VARCHAR(128) NOT NULL,
                    recorded_at_utc DATETIME(6) NOT NULL,
                    recorded_by BIGINT NOT NULL REFERENCES app_users(id),
                    payment_method VARCHAR(16) NOT NULL CHECK (payment_method IN ('CASH','TRANSFER')),
                    note TEXT,
                    UNIQUE (receivable_id, client_request_id)
                )
                """);
        jdbc.execute("""
                CREATE TABLE payment_voids (
                    payment_id BIGINT PRIMARY KEY REFERENCES receivable_payments(id),
                    reason TEXT NOT NULL, voided_by BIGINT NOT NULL REFERENCES app_users(id),
                    voided_at_utc DATETIME(6) NOT NULL)
                """);
    }

    @BeforeEach
    void seed() {
        for (String table : List.of("payment_voids", "receivable_payments", "receivables", "billing_targets", "billing_period_fees",
                "billing_periods", "fee_rates", "fee_types", "app_users", "apartments")) {
            jdbc.update("DELETE FROM " + table);
        }
        jdbc.update("INSERT INTO apartments (id, code, area_m2) VALUES (101, 'A101', 70), (102, 'A102', 62.50)");
        jdbc.update("""
                INSERT INTO app_users (id, username, password_hash, role_code)
                VALUES (1, 'bql', 'unused', 'BQL'), (2, 'accountant', 'unused', 'ACCOUNTANT')
                """);
        jdbc.update("INSERT INTO fee_types (id, code, name, calculation_method) VALUES (1, 'DEMO-AREA', 'Area', 'per_m2')");
        jdbc.update("INSERT INTO fee_rates (id, fee_type_id, unit_price_vnd, effective_from) VALUES (1, 1, 7000, '2000-01-01')");
        jdbc.update("INSERT INTO billing_periods (id, period_code, starts_on, ends_before, status, closed_at_utc, closed_by) VALUES (1, '2026-10', '2026-10-01', '2026-11-01', 'OPEN', NULL, NULL)");
        jdbc.update("INSERT INTO billing_period_fees VALUES (1, 1)");
        jdbc.update("INSERT INTO billing_targets VALUES (1, 1, 101), (1, 1, 102)");
        jdbc.update("""
                INSERT INTO receivables (id, billing_period_id, fee_type_id, apartment_id, fee_rate_id,
                    calculation_method, area_m2, unit_price_vnd, amount_vnd, issued_at_utc, issued_by, status)
                VALUES (11, 1, 1, 101, 1, 'per_m2', 70, 7000, 490000, '2026-10-01 08:00:00', 2, 'UNPAID'),
                       (12, 1, 1, 102, 1, 'per_m2', 62.50, 7000, 437500, '2026-10-01 08:00:00', 2, 'UNPAID')
                """);
    }

    @Test
    void closedPeriodBlocksIssuanceButStillAllowsVoidAndRecollection() throws Exception {
        String bql = bearer(1, "bql", "BQL");
        String accountant = accountant();
        String close = "/api/v1/billing/periods/1/close";
        mvc.perform(post(close)).andExpect(status().isUnauthorized());
        mvc.perform(post(close).header("Authorization", accountant)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/billing/periods/99/close").header("Authorization", bql))
                .andExpect(status().isNotFound());
        mvc.perform(post(close).header("Authorization", bql)).andExpect(status().isOk())
                .andExpect(jsonPath("$.periodCode").value("2026-10")).andExpect(jsonPath("$.status").value("CLOSED"));
        mvc.perform(post(close).header("Authorization", bql)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PERIOD_CLOSED"));
        assertEquals(1L, jdbc.queryForObject(
                "SELECT closed_by FROM billing_periods WHERE closed_at_utc IS NOT NULL", Long.class));
        for (String action : List.of("preview", "issue")) {
            mvc.perform(post("/api/v1/receivables/" + action).header("Authorization", accountant)
                    .contentType(MediaType.APPLICATION_JSON).content("""
                            {"periodId":1,"feeTypeId":1}
                            """)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PERIOD_CLOSED"));
        }
        collect(11, accountant, body("300000", "first").replace("CASH", "TRANSFER"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.paymentMethod").value("TRANSFER"));
        var original = jdbc.queryForMap("SELECT * FROM receivable_payments");
        assertEquals("TRANSFER", original.get("payment_method"));
        String url = "/api/v1/payments/" + original.get("id") + "/void";
        String reason = """
                {"reason":"Ghi nhầm căn"}
                """;
        mvc.perform(post(url)).andExpect(status().isUnauthorized());
        mvc.perform(post(url).header("Authorization", bql).contentType(MediaType.APPLICATION_JSON).content(reason))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/payments/9999/void").header("Authorization", accountant)
                .contentType(MediaType.APPLICATION_JSON).content(reason)).andExpect(status().isNotFound());
        // CX-1-08: an id that can never exist is a bad request, not a missing payment.
        for (String id : List.of("0", "-1")) {
            mvc.perform(post("/api/v1/payments/" + id + "/void").header("Authorization", accountant)
                    .contentType(MediaType.APPLICATION_JSON).content(reason)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("paymentId"));
        }
        mvc.perform(post(url).header("Authorization", accountant).contentType(MediaType.APPLICATION_JSON)
                .content(reason.replace("Ghi nhầm căn", "   "))).andExpect(status().isBadRequest());
        // CX-1-04: a reason made only of no-break spaces is blank too.
        for (String blank : List.of("\\u00a0", "\\u2007\\u202f", "\\ufeff \\u3000")) {
            mvc.perform(post(url).header("Authorization", accountant).contentType(MediaType.APPLICATION_JSON)
                    .content(reason.replace("Ghi nhầm căn", blank))).andExpect(status().isBadRequest());
        }
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM payment_voids", Integer.class));
        mvc.perform(post(url).header("Authorization", accountant).contentType(MediaType.APPLICATION_JSON)
                        .content(reason.replace("Ghi nhầm căn", "\\u00a0Ghi nhầm căn\\u202f")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.voided").value(true))
                .andExpect(jsonPath("$.voidedBy").value(2)).andExpect(jsonPath("$.voidedAt").isString())
                .andExpect(jsonPath("$.paidVndExact").value("0")).andExpect(jsonPath("$.remainingVndExact").value("490000"));
        mvc.perform(post(url).header("Authorization", accountant).contentType(MediaType.APPLICATION_JSON).content(reason))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PAYMENT_ALREADY_VOIDED"));
        assertEquals("Ghi nhầm căn", jdbc.queryForObject("SELECT reason FROM payment_voids", String.class));
        assertEquals(original, jdbc.queryForMap("SELECT * FROM receivable_payments"));
        collect(11, accountant, body("300000", "first")).andExpect(status().isConflict());
        collect(11, accountant, body("300000", "second")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.remainingVndExact").value("190000"));
    }

    @Test
    void paymentMethodIsRequiredAndStrict() throws Exception {
        String accountant = accountant();
        for (String invalid : List.of(body("1", "invalid").replace("CASH", "cash"), """
                {"amountVndExact":"1","clientRequestId":"missing"}
                """)) {
            collect(11, accountant, invalid).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("paymentMethod"));
        }
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM receivable_payments", Integer.class));
    }

    @Test
    void twoPaymentsKeepTheSnapshotAndReceiptAmounts() throws Exception {
        var snapshot = jdbc.queryForList("SELECT * FROM receivables ORDER BY id");
        String accountant = accountant();
        collect(11, accountant, body("300000", "req-a101-01"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.paymentId").isNumber())
                .andExpect(jsonPath("$.receiptCode").isString())
                .andExpect(jsonPath("$.receivableAmountVndExact").value("490000"))
                .andExpect(jsonPath("$.paymentAmountVndExact").value("300000"))
                .andExpect(jsonPath("$.paidVndExact").value("300000"))
                .andExpect(jsonPath("$.remainingVndExact").value("190000"))
                .andExpect(jsonPath("$.paymentStatus").value("PARTIALLY_PAID"));
        var firstPayment = jdbc.queryForMap("SELECT * FROM receivable_payments");
        assertEquals(2L, firstPayment.get("recorded_by"));
        assertEquals("Thu thử", firstPayment.get("note"));
        List<?> firstRow = jdbc.queryForList("SELECT * FROM receivable_payments ORDER BY id");

        collect(11, accountant, body("300000", "req-a101-01")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_PAYMENT_REQUEST"));
        collect(11, accountant, body("100000", "req-a101-01")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_PAYMENT_REQUEST"));
        collect(11, accountant, body("200000", "req-a101-02")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PAYMENT_EXCEEDS_BALANCE"));
        assertEquals(firstRow, jdbc.queryForList("SELECT * FROM receivable_payments ORDER BY id"));

        collect(11, accountant, body("190000", "req-a101-02"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.paidVndExact").value("490000"))
                .andExpect(jsonPath("$.remainingVndExact").value("0"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
        collect(11, accountant, body("1", "req-a101-03")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PAYMENT_EXCEEDS_BALANCE"));
        var rows = jdbc.queryForList("SELECT * FROM receivable_payments ORDER BY id");
        assertEquals(2, rows.size());
        assertEquals(firstPayment, rows.getFirst());
        assertEquals(new BigDecimal("490000"), rows.getLast().get("paid_after_vnd"));
        assertNotEquals(rows.getFirst().get("receipt_code"), rows.getLast().get("receipt_code"));
        assertEquals(snapshot, jdbc.queryForList("SELECT * FROM receivables ORDER BY id"));
    }

    @Test
    void requestIdsAndBalancesAreScopedToEachReceivable() throws Exception {
        String accountant = accountant();
        collect(11, accountant, body("300000", "same-id")).andExpect(status().isCreated());
        collect(12, accountant, body("300000", "same-id")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.remainingVndExact").value("137500"));
        assertEquals(List.of(11L, 12L), jdbc.queryForList(
                "SELECT receivable_id FROM receivable_payments ORDER BY id", Long.class));
    }

    @Test
    void deniedAndInvalidRequestsNeverWrite() throws Exception {
        var snapshot = jdbc.queryForList("SELECT * FROM receivables ORDER BY id");
        mvc.perform(post(URL, 11).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        collect(11, bearer(1, "bql", "BQL"), "{}")
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        String accountant = accountant();
        String revoked = accountant();
        tokens.revoke(revoked.substring("Bearer ".length()));
        collect(11, revoked, body("300000", "revoked")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        collect(11, accountant, """
                {"amountVndExact":null,"clientRequestId":"null-amount"}
                """).andExpect(status().isBadRequest());
        for (String invalid : List.of("", "0", "-1", "1.5", "0001", "9999999999999999999")) {
            collect(11, accountant, body(invalid, "invalid")).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.field").value("amountVndExact"));
        }
        collect(11, accountant, body("10", "invalid id")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("clientRequestId"));
        collect(11, accountant, """
                {"amountVndExact":10,"clientRequestId":"invalid"}
                """).andExpect(status().isBadRequest());
        collect(0, accountant, body("10", "missing")).andExpect(status().isBadRequest());
        collect(99, accountant, body("10", "missing")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RECEIVABLE_NOT_FOUND"));
        assertEquals(List.of(), jdbc.queryForList("SELECT id FROM receivable_payments"));
        assertEquals(snapshot, jdbc.queryForList("SELECT * FROM receivables ORDER BY id"));
    }

    @Test
    void errorAfterInsertRollsBackPaymentAndRequestId() throws Exception {
        var snapshot = jdbc.queryForList("SELECT * FROM receivables ORDER BY id");
        doAnswer(invocation -> {
            assertEquals(1, invocation.callRealMethod());
            throw new IllegalStateException("Test failure after insert");
        }).doCallRealMethod().when(jdbc).update(any(PreparedStatementCreator.class), any(KeyHolder.class));

        String accountant = accountant();
        String request = body("300000", "retry-after-rollback");
        collect(11, accountant, request).andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"));
        assertEquals(List.of(), jdbc.queryForList("SELECT id FROM receivable_payments"));
        collect(11, accountant, request).andExpect(status().isCreated());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM receivable_payments", Integer.class));
        assertEquals(snapshot, jdbc.queryForList("SELECT * FROM receivables ORDER BY id"));
    }

    private ResultActions collect(long id, String bearer, String json) throws Exception {
        return mvc.perform(post(URL, id).header("Authorization", bearer)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String accountant() {
        return bearer(2, "accountant", "ACCOUNTANT");
    }

    private String bearer(long id, String username, String role) {
        var version = jdbc.queryForObject("SELECT session_changed_at FROM app_users WHERE id = ?",
                LocalDateTime.class, id);
        return "Bearer " + tokens.issue(new UserDto(id, username, role), version).value();
    }

    private static String body(String amount, String requestId) {
        return """
                {"amountVndExact":"%s","clientRequestId":"%s","paymentMethod":"CASH","note":"Thu thử"}
                """.formatted(amount, requestId);
    }
}
