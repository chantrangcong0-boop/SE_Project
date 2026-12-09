package com.example.backend.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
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
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:payment-read;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PaymentReadApiTest {
    private static final String RECEIVABLES = "/api/v1/receivables";
    private static final String BALANCES = RECEIVABLES + "/balances";
    private static final String HISTORY = RECEIVABLES + "/11/payments";
    private static final String RECEIPT = "/api/v1/payments/{id}/receipt";

    @Autowired MockMvc securedMvc;
    @Autowired WebApplicationContext context;
    @Autowired DataSource dataSource;
    @Autowired JdbcTemplate jdbc;
    @Autowired TokenStore tokens;
    private MockMvc contractMvc;

    @BeforeAll
    void migrate() throws Exception {
        Path database = Path.of("..", "database");
        String payments = Files.readString(database.resolve("08_sprint3_payments.sql"))
                .replace(" COLLATE utf8mb4_0900_bin", "");
        new ResourceDatabasePopulator(new FileSystemResource(database.resolve("05_sprint2_receivables.sql")),
                new ByteArrayResource(payments.getBytes(StandardCharsets.UTF_8), "Sprint 3 DDL for H2"))
                .execute(dataSource);
        // Contract tests exercise MVC and JDBC while the team integrates the production GET matchers.
        contractMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @BeforeEach
    void seed() {
        for (String table : List.of("receivable_payments", "receivables", "billing_targets", "billing_period_fees",
                "billing_periods", "fee_rates", "fee_types", "app_users", "apartments")) {
            jdbc.update("DELETE FROM " + table);
        }

        jdbc.update("INSERT INTO apartments (id, code, area_m2) VALUES (101, 'A101', 75), (102, 'A102', 62.50)");
        jdbc.update("""
                INSERT INTO app_users (id, username, password_hash, role_code)
                VALUES (2, 'accountant', 'unused', 'ACCOUNTANT'), (3, 'restricted', 'unused', 'OTHER')
                """);
        jdbc.update("INSERT INTO fee_types (id, code, name, calculation_method) VALUES (1, 'DEMO-AREA', 'Area', 'per_m2')");
        jdbc.update("INSERT INTO fee_rates (id, fee_type_id, unit_price_vnd, effective_from) VALUES (1, 1, 8000, '2000-01-01')");
        jdbc.update("""
                INSERT INTO billing_periods VALUES
                  (1, '2026-10', '2026-10-01', '2026-11-01', 'OPEN'),
                  (2, '2026-11', '2026-11-01', '2026-12-01', 'OPEN')
                """);
        jdbc.update("INSERT INTO billing_period_fees VALUES (1, 1), (2, 1)");
        jdbc.update("INSERT INTO billing_targets VALUES (1, 1, 101), (1, 1, 102), (2, 1, 101)");
        jdbc.update("""
                INSERT INTO receivables (id, billing_period_id, fee_type_id, apartment_id, fee_rate_id,
                    calculation_method, area_m2, unit_price_vnd, amount_vnd, issued_at_utc, issued_by, status)
                VALUES (11, 1, 1, 101, 1, 'per_m2', 70, 7000, 490000, '2026-10-01 08:00:00', 2, 'UNPAID'),
                       (12, 1, 1, 102, 1, 'per_m2', 62.50, 7000, 437500, '2026-10-01 08:00:00', 2, 'UNPAID')
                """);
    }

    @Test
    void balancesFollowEachPaymentAndKeepTheSprint2Snapshot() throws Exception {
        var original = jdbc.queryForList("SELECT * FROM receivables ORDER BY id");
        expectA101Balance("0", "490000", "UNPAID");
        contractMvc.perform(get(HISTORY)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        collect(21, 11, 300000, 300000, "2026-10-20 03:00:00.123456");
        expectA101Balance("300000", "190000", "PARTIALLY_PAID");
        collect(22, 11, 190000, 490000, "2026-10-20 03:00:00.123456");
        collect(23, 12, 50000, 50000, "2026-10-20 03:00:00.123456");
        var payments = jdbc.queryForList("SELECT * FROM receivable_payments ORDER BY id");
        expectA101Balance("490000", "0", "PAID")
                .andExpect(jsonPath("$[1].receivableId").value(12))
                .andExpect(jsonPath("$[1].apartmentCode").value("A102"))
                .andExpect(jsonPath("$[1].paidVndExact").value("50000"))
                .andExpect(jsonPath("$[1].remainingVndExact").value("387500"));

        securedMvc.perform(get(RECEIVABLES).param("periodId", "1").header("Authorization", bearer(2, "accountant", "ACCOUNTANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].amountVndExact").value("490000"))
                .andExpect(jsonPath("$[0].status").value("UNPAID"))
                .andExpect(jsonPath("$[0].paymentStatus").doesNotExist());
        assertEquals(original, jdbc.queryForList("SELECT * FROM receivables ORDER BY id"));
        assertEquals(payments, jdbc.queryForList("SELECT * FROM receivable_payments ORDER BY id"));
    }

    @Test
    void historyIsScopedAndOrdersTiesByIdWhileReceiptsKeepTheirOriginalBalances() throws Exception {
        collect(22, 11, 190000, 490000, "2026-10-20 03:00:00.123456");
        collect(21, 11, 300000, 300000, "2026-10-20 03:00:00.123456");
        collect(20, 12, 50000, 100000, "2026-10-20 04:00:00.000000");
        collect(23, 12, 50000, 50000, "2026-10-20 02:00:00.000000");

        contractMvc.perform(get(HISTORY)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].paymentId").value(21))
                .andExpect(jsonPath("$[0].paymentAmountVndExact").value("300000"))
                .andExpect(jsonPath("$[1].paymentId").value(22));
        contractMvc.perform(get(RECEIVABLES + "/12/payments")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].paymentId").value(23))
                .andExpect(jsonPath("$[1].paymentId").value(20));
        contractMvc.perform(get(RECEIPT, 21)).andExpect(status().isOk())
                .andExpect(jsonPath("$.receivableId").value(11))
                .andExpect(jsonPath("$.receiptCode").value("PT-21"))
                .andExpect(jsonPath("$.apartmentCode").value("A101"))
                .andExpect(jsonPath("$.periodCode").value("2026-10"))
                .andExpect(jsonPath("$.feeCode").value("DEMO-AREA"))
                .andExpect(jsonPath("$.receivableAmountVndExact").value("490000"))
                .andExpect(jsonPath("$.paidAfterVndExact").value("300000"))
                .andExpect(jsonPath("$.remainingAfterVndExact").value("190000"))
                .andExpect(jsonPath("$.recordedAt").value("2026-10-20T03:00:00.123456Z"))
                .andExpect(jsonPath("$.recordedBy").value(2))
                .andExpect(jsonPath("$.recordedByUsername").value("accountant"))
                .andExpect(jsonPath("$.note").value("Test receipt"))
                .andExpect(jsonPath("$.clientRequestId").doesNotExist());
        contractMvc.perform(get(RECEIPT, 22)).andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentAmountVndExact").value("190000"))
                .andExpect(jsonPath("$.paidAfterVndExact").value("490000"))
                .andExpect(jsonPath("$.remainingAfterVndExact").value("0"));
        contractMvc.perform(get(RECEIPT, 20)).andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentCode").value("A102"));
    }

    @Test
    void distinguishesEmptyResultsFromMissingRecordsAndInvalidIds() throws Exception {
        contractMvc.perform(get(BALANCES).param("periodId", "2"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        contractMvc.perform(get(BALANCES).param("periodId", "99"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("PERIOD_NOT_FOUND"));
        contractMvc.perform(get(RECEIVABLES + "/99/payments"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("RECEIVABLE_NOT_FOUND"));
        contractMvc.perform(get(RECEIPT, 99))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("PAYMENT_NOT_FOUND"));
        contractMvc.perform(get(BALANCES))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        contractMvc.perform(get(RECEIVABLES + "/invalid/payments"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        contractMvc.perform(get(RECEIPT, 0))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("paymentId"));
    }

    @Test
    void missingSessionsAndUnlistedRolesCannotRead() throws Exception {
        String restricted = bearer(3, "restricted", "OTHER");
        for (String path : List.of(BALANCES + "?periodId=1", HISTORY, "/api/v1/payments/21/receipt")) {
            securedMvc.perform(get(path))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("WWW-Authenticate", "Bearer"))
                    .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
            securedMvc.perform(get(path).header("Authorization", restricted))
                    .andExpect(status().isForbidden());
        }
    }

    private ResultActions expectA101Balance(String paid, String remaining, String paymentStatus) throws Exception {
        return contractMvc.perform(get(BALANCES).param("periodId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].receivableId").value(11))
                .andExpect(jsonPath("$[0].apartmentCode").value("A101"))
                .andExpect(jsonPath("$[0].periodCode").value("2026-10"))
                .andExpect(jsonPath("$[0].feeCode").value("DEMO-AREA"))
                .andExpect(jsonPath("$[0].receivableAmountVndExact").value("490000"))
                .andExpect(jsonPath("$[0].paidVndExact").value(paid))
                .andExpect(jsonPath("$[0].remainingVndExact").value(remaining))
                .andExpect(jsonPath("$[0].paymentStatus").value(paymentStatus));
    }

    private void collect(long paymentId, long receivableId, long amount, long paidAfter, String time) {
        jdbc.update("""
                INSERT INTO receivable_payments (id, receivable_id, receipt_code, amount_vnd, paid_after_vnd,
                    client_request_id, recorded_at_utc, recorded_by, note)
                VALUES (?, ?, ?, ?, ?, ?, CAST(? AS TIMESTAMP), 2, 'Test receipt')
                """, paymentId, receivableId, "PT-" + paymentId, amount, paidAfter, "req-" + paymentId, time);
    }

    private String bearer(long userId, String username, String role) {
        var version = jdbc.queryForObject("SELECT session_changed_at FROM app_users WHERE id=?", LocalDateTime.class, userId);
        return "Bearer " + tokens.issue(new UserDto(userId, username, role), version).value();
    }
}
