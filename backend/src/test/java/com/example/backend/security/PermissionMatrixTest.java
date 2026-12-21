package com.example.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import javax.sql.DataSource;
import com.example.backend.auth.AppUserRepository;
import com.example.backend.auth.UserDto;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

/** HT3.06: real global filter chain, no test override of route permissions. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ht306-permissions;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PermissionMatrixTest {
    enum Actor { NONE, BQL, ACCOUNTANT }
    record Route(String id, String method, String path, String body, int bql, int accountant) {
        @Override public String toString() { return id; }
    }
    private static final List<String> TABLES = List.of("donations", "donation_campaigns", "utility_readings",
            "vehicles", "resident_registrations", "resident_events",
            "payment_voids", "receivable_payments", "receivables", "billing_targets",
            "billing_period_fees", "billing_periods", "fee_rates", "fee_types", "residents", "apartments", "app_users");
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;
    @Autowired AppUserRepository users;
    @Autowired TokenStore tokens;
    @Autowired JsonMapper mapper;
    @Autowired PasswordEncoder passwords;

    @BeforeAll
    void migrateIsolatedH2() {
        new ResourceDatabasePopulator(new FileSystemResource(Path.of("..", "database", "05_sprint2_receivables.sql")), new ClassPathResource("h2/v2-row-version.sql"),
                new FileSystemResource(Path.of("..", "database", "12_ht3_bluemoon_tables.sql")),
                new ClassPathResource("h2/ht3-billing-alter.sql"),
                new ClassPathResource("h2/v2-vehicle-plate-key.sql"))
                .execute(dataSource);
        // H2 shape of migrations 08 and 10; this does not claim MySQL grants/locking coverage.
        jdbc.execute("ALTER TABLE billing_periods ADD closed_at_utc DATETIME(6)");
        jdbc.execute("ALTER TABLE billing_periods ADD closed_by BIGINT REFERENCES app_users(id)");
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
                    payment_method VARCHAR(16) DEFAULT 'CASH' NOT NULL CHECK (payment_method IN ('CASH','TRANSFER')),
                    note TEXT,
                    UNIQUE (receivable_id,client_request_id))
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
        for (String table : TABLES) jdbc.update("DELETE FROM " + table);
        jdbc.execute("ALTER TABLE app_users ALTER COLUMN id RESTART WITH 100");
        tokens.revokeAllForUser(1);
        tokens.revokeAllForUser(2);
        jdbc.update("""
                INSERT INTO app_users(id,username,password_hash,role_code)
                VALUES (1,'matrix_bql','unused','BQL'),(2,'matrix_kt','unused','ACCOUNTANT')
                """);
        jdbc.update("INSERT INTO apartments(id,code,area_m2) VALUES (101,'A101',70),(102,'A102',62.50)");
        jdbc.update("INSERT INTO residents(id,apartment_id,full_name) VALUES (1001,101,'Synthetic resident')");
        jdbc.update("""
                INSERT INTO vehicles(id,apartment_id,vehicle_type,plate_number,status,registered_on,created_by)
                VALUES (41,101,'CAR','30K-00001','ACTIVE','2026-01-01',1)
                """);
        jdbc.update("""
                INSERT INTO resident_registrations(id,resident_id,kind,starts_on,reason,created_by,created_at_utc)
                VALUES (31,1001,'TEMP_RESIDENCE','2026-11-01','Synthetic',1,'2026-11-01 08:00:00')
                """);
        jdbc.update("INSERT INTO fee_types(id,code,name,calculation_method) VALUES (1,'DEMO-AREA','Area','per_m2')");
        jdbc.update("INSERT INTO fee_rates(id,fee_type_id,unit_price_vnd,effective_from) VALUES (1,1,7000,'2000-01-01')");
        jdbc.update("""
                INSERT INTO billing_periods(id,period_code,starts_on,ends_before,status)
                VALUES (1,'2026-10','2026-10-01','2026-11-01','OPEN'),(2,'2026-11','2026-11-01','2026-12-01','OPEN')
                """);
        // HT3.12: kỳ 3 có phí điện tính theo chỉ số; đợt đóng góp 51 đang mở.
        jdbc.update("INSERT INTO fee_types(id,code,name,calculation_method) VALUES (2,'DIEN','Điện','per_unit')");
        jdbc.update("INSERT INTO fee_rates(id,fee_type_id,unit_price_vnd,effective_from) VALUES (2,2,3500,'2000-01-01')");
        jdbc.update("""
                INSERT INTO billing_periods(id,period_code,starts_on,ends_before,status)
                VALUES (3,'2026-12','2026-12-01','2027-01-01','OPEN')
                """);
        jdbc.update("INSERT INTO billing_period_fees VALUES (1,1),(2,1),(3,2)");
        jdbc.update("INSERT INTO billing_targets VALUES (1,1,101),(2,1,101),(3,2,101)");
        jdbc.update("""
                INSERT INTO donation_campaigns(id,code,name,starts_on,status,created_by,created_at_utc)
                VALUES (51,'MATRIX-QUY','Synthetic campaign','2026-12-01','OPEN',1,'2026-12-01 08:00:00')
                """);
        jdbc.update("""
                INSERT INTO receivables(id,billing_period_id,fee_type_id,apartment_id,fee_rate_id,
                    calculation_method,area_m2,unit_price_vnd,amount_vnd,issued_at_utc,issued_by,status)
                VALUES (11,1,1,101,1,'per_m2',70,7000,490000,'2026-10-01 08:00:00',1,'UNPAID')
                """);
        jdbc.update("""
                INSERT INTO receivable_payments(id,receivable_id,receipt_code,amount_vnd,paid_after_vnd,
                    client_request_id,recorded_at_utc,recorded_by,note)
                VALUES (21,11,'MATRIX-RECEIPT',10000,10000,'seed','2026-10-01 09:00:00',2,NULL)
                """);
    }

    static Stream<Arguments> activeMatrix() {
        return cross(List.of(
            new Route("APARTMENT-LIST", "GET", "/api/v1/apartments", null, 200, 200),
            new Route("APARTMENT-DETAIL", "GET", "/api/v1/apartments/101", null, 200, 200),
            new Route("RESIDENT-LIST", "GET", "/api/v1/apartments/101/residents", null, 200, 200),
            new Route("APARTMENT-CREATE", "POST", "/api/v1/apartments", "{\"code\":\"A999\",\"areaM2\":50}", 201, 403),
            new Route("APARTMENT-UPDATE", "PATCH", "/api/v1/apartments/101", "{\"areaM2\":72,\"version\":0}", 200, 403),
            new Route("APARTMENT-DELETE", "DELETE", "/api/v1/apartments/102", null, 204, 403),
            new Route("FEE-LIST", "GET", "/api/v1/billing/fees", null, 200, 200),
            new Route("FEE-CREATE", "POST", "/api/v1/billing/fees", "{\"code\":\"MATRIX-FIXED\",\"name\":\"Fixed\",\"calculationMethod\":\"fixed\",\"active\":true}", 201, 403),
            new Route("FEE-UPDATE", "PATCH", "/api/v1/billing/fees/1", "{\"code\":\"DEMO-AREA\",\"name\":\"Updated\",\"calculationMethod\":\"per_m2\",\"active\":true,\"version\":0}", 200, 403),
            new Route("RATE-LIST", "GET", "/api/v1/billing/fees/1/rates", null, 200, 200),
            new Route("RATE-CREATE", "POST", "/api/v1/billing/fees/1/rates", "{\"unitPriceVnd\":5000,\"effectiveFrom\":\"1900-01-01\",\"effectiveTo\":\"1901-01-01\",\"version\":0}", 201, 403),
            new Route("RATE-UPDATE", "PATCH", "/api/v1/billing/fees/1/rates/1", "{\"unitPriceVnd\":7000,\"effectiveFrom\":\"2000-01-01\",\"effectiveTo\":null,\"version\":0}", 200, 403),
            new Route("PERIOD-LIST", "GET", "/api/v1/billing/periods", null, 200, 200),
            new Route("PERIOD-DETAIL", "GET", "/api/v1/billing/periods/2", null, 200, 200),
            new Route("PERIOD-CREATE", "POST", "/api/v1/billing/periods", "{\"periodCode\":\"2027-02\",\"startsOn\":\"2027-02-01\",\"endsBefore\":\"2027-03-01\",\"fees\":[{\"feeTypeId\":1,\"apartmentIds\":[101]}]}", 201, 403),
            new Route("PERIOD-SCOPE", "PATCH", "/api/v1/billing/periods/2/scope", null, 200, 403),
            new Route("RECEIVABLE-PREVIEW", "POST", "/api/v1/receivables/preview", "{\"periodId\":2,\"feeTypeId\":1}", 200, 200),
            new Route("RECEIVABLE-ISSUE", "POST", "/api/v1/receivables/issue", "{\"periodId\":2,\"feeTypeId\":1}", 201, 201),
            new Route("RECEIVABLE-LIST", "GET", "/api/v1/receivables?periodId=1", null, 200, 200),
            new Route("BALANCE-READ", "GET", "/api/v1/receivables/balances?periodId=1", null, 200, 200),
            new Route("PAYMENT-HISTORY", "GET", "/api/v1/receivables/11/payments", null, 200, 200),
            new Route("PAYMENT-RECEIPT", "GET", "/api/v1/payments/21/receipt", null, 200, 200),
            new Route("PAYMENT-WRITE", "POST", "/api/v1/receivables/11/payments", "{\"amountVndExact\":\"1000\",\"clientRequestId\":\"matrix-pay-01\",\"paymentMethod\":\"CASH\"}", 403, 201),
            new Route("USER-LIST", "GET", "/api/v1/users", null, 200, 403),
            new Route("USER-CREATE", "POST", "/api/v1/users", null, 201, 403),
            new Route("USER-LOCK", "PATCH", "/api/v1/users/2", "{\"active\":false}", 200, 403),
            new Route("USER-UNLOCK", "PATCH", "/api/v1/users/2", "{\"active\":true}", 200, 403),
            new Route("USER-PASSWORD", "POST", "/api/v1/users/2/password", null, 200, 403)
        ));
    }

    @ParameterizedTest(name = "{0} / {1}")
    @MethodSource("activeMatrix")
    void everyAvailableRouteUsesTheOfficialMatrix(Route route, Actor actor) throws Exception {
        execute(route, actor);
    }

    @ParameterizedTest(name = "{0} / {1}")
    @MethodSource("pendingPayments")
    void paymentVoidAndPeriodClose(Route route, Actor actor) throws Exception { execute(route, actor); }

    static Stream<Arguments> pendingPayments() {
        return cross(List.of(
            new Route("PAYMENT-VOID", "POST", "/api/v1/payments/21/void", "{\"reason\":\"Synthetic correction\"}", 403, 200),
            new Route("PERIOD-CLOSE", "POST", "/api/v1/billing/periods/2/close", "{}", 200, 403)
        ));
    }

    @ParameterizedTest(name = "{0} / {1}")
    @MethodSource("pendingReports")
    void reportsCsvAndApartmentBalances(Route route, Actor actor) throws Exception { execute(route, actor); }

    static Stream<Arguments> pendingReports() {
        return cross(List.of(
            new Route("REPORT-PERIOD", "GET", "/api/v1/reports/periods/1", null, 200, 200),
            new Route("REPORT-CSV", "GET", "/api/v1/reports/periods/1/export.csv", null, 200, 200),
            new Route("APARTMENT-BALANCE", "GET", "/api/v1/apartments/101/receivables", null, 200, 200)
        ));
    }

    @ParameterizedTest(name = "{0} / {1}")
    @MethodSource("pendingResidents")
    void residentWrites(Route route, Actor actor) throws Exception { execute(route, actor); }

    static Stream<Arguments> pendingResidents() {
        return cross(List.of(
            new Route("RESIDENT-CREATE", "POST", "/api/v1/apartments/101/residents", "{\"fullName\":\"Synthetic resident 2\",\"phone\":null,\"isHead\":false}", 201, 403),
            new Route("RESIDENT-UPDATE", "PATCH", "/api/v1/residents/1001", "{\"fullName\":\"Synthetic updated\",\"isHead\":false,\"version\":0}", 200, 403),
            new Route("RESIDENT-MOVE-OUT", "POST", "/api/v1/residents/1001/move-out", "{\"movedOutOn\":\"2026-12-15\",\"version\":0}", 200, 403)
        ));
    }

    @ParameterizedTest(name = "{0} / {1}")
    @MethodSource("residentRecords")
    void residentRegistrationsAndHistory(Route route, Actor actor) throws Exception { execute(route, actor); }

    static Stream<Arguments> residentRecords() {
        return cross(List.of(
            new Route("REGISTRATION-LIST", "GET", "/api/v1/apartments/101/registrations", null, 200, 200),
            new Route("RESIDENT-HISTORY", "GET", "/api/v1/apartments/101/resident-events", null, 200, 200),
            new Route("REGISTRATION-CREATE", "POST", "/api/v1/residents/1001/registrations",
                    "{\"kind\":\"TEMP_ABSENCE\",\"startsOn\":\"2026-12-01\",\"reason\":\"Synthetic\"}", 201, 403),
            new Route("REGISTRATION-END", "POST", "/api/v1/registrations/31/end", "{\"endedOn\":\"2026-12-05\"}", 200, 403),
            // Khai báo 31 đã bắt đầu: qua được quyền rồi mới bị 409, Kế toán bị chặn 403.
            new Route("REGISTRATION-CANCEL", "POST", "/api/v1/registrations/31/cancel", "{}", 409, 403)
        ));
    }

    @ParameterizedTest(name = "{0} / {1}")
    @MethodSource("vehiclesAndPassword")
    void vehiclesAndOwnPassword(Route route, Actor actor) throws Exception { execute(route, actor); }

    @ParameterizedTest(name = "{0} / {1}")
    @MethodSource("readingsAndDonations")
    void utilityReadingsAndDonations(Route route, Actor actor) throws Exception { execute(route, actor); }

    static Stream<Arguments> readingsAndDonations() {
        return cross(List.of(
            new Route("READING-LIST", "GET", "/api/v1/billing/periods/3/fees/2/readings", null, 200, 200),
            new Route("READING-SAVE", "POST", "/api/v1/billing/periods/3/fees/2/readings",
                    "{\"readings\":[{\"apartmentId\":101,\"quantity\":\"120.5\"}]}", 200, 200),
            new Route("CAMPAIGN-LIST", "GET", "/api/v1/donations/campaigns", null, 200, 200),
            new Route("STATISTICS", "GET", "/api/v1/statistics/overview", null, 200, 200),
            new Route("CAMPAIGN-CREATE", "POST", "/api/v1/donations/campaigns",
                    "{\"code\":\"MATRIX-NEW\",\"name\":\"Synthetic\",\"startsOn\":\"2026-12-01\"}", 201, 403),
            new Route("CAMPAIGN-CLOSE", "POST", "/api/v1/donations/campaigns/51/close", null, 200, 403),
            new Route("DONATION-LIST", "GET", "/api/v1/donations/campaigns/51/donations", null, 200, 200),
            new Route("DONATION-CREATE", "POST", "/api/v1/donations/campaigns/51/donations",
                    "{\"apartmentId\":101,\"amountVndExact\":\"200000\",\"paymentMethod\":\"CASH\",\"clientRequestId\":\"matrix-don-1\"}",
                    403, 201)
        ));
    }

    static Stream<Arguments> vehiclesAndPassword() {
        return cross(List.of(
            new Route("VEHICLE-LIST", "GET", "/api/v1/apartments/101/vehicles", null, 200, 200),
            new Route("VEHICLE-CREATE", "POST", "/api/v1/apartments/101/vehicles",
                    "{\"vehicleType\":\"MOTORBIKE\",\"plateNumber\":\"29X1-99999\"}", 201, 403),
            new Route("VEHICLE-REMOVE", "POST", "/api/v1/vehicles/41/remove", "{\"removedOn\":\"2026-12-05\"}", 200, 403),
            new Route("OWN-PASSWORD", "POST", "/api/v1/auth/password", null, 204, 204)
        ));
    }

    private static Stream<Arguments> cross(List<Route> routes) {
        return routes.stream().flatMap(route -> Stream.of(Actor.values()).map(actor -> Arguments.of(route, actor)));
    }

    private void execute(Route route, Actor actor) throws Exception {
        String body = route.body();
        if (route.id().equals("OWN-PASSWORD")) {
            String currentPassword = UUID.randomUUID().toString();
            long userId = actor == Actor.BQL ? 1 : 2;
            jdbc.update("UPDATE app_users SET password_hash = ? WHERE id = ?", passwords.encode(currentPassword), userId);
            body = mapper.writeValueAsString(Map.of("currentPassword", currentPassword, "newPassword", UUID.randomUUID().toString()));
        } else if (route.id().equals("USER-CREATE")) {
            body = mapper.writeValueAsString(Map.of("username", "matrix_new", "role", "ACCOUNTANT", "password", UUID.randomUUID().toString()));
        } else if (route.id().equals("USER-PASSWORD")) {
            body = mapper.writeValueAsString(Map.of("password", UUID.randomUUID().toString()));
        } else if (route.id().equals("PERIOD-SCOPE")) {
            String period = mvc.perform(get("/api/v1/billing/periods/2").header("Authorization", bearer(1)))
                    .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            body = mapper.writeValueAsString(Map.of("scopeVersion", mapper.readTree(period).get("scopeVersion").asText(),
                    "version", mapper.readTree(period).get("version").asInt(),
                    "fees", List.of(Map.of("feeTypeId", 1, "apartmentIds", List.of(101)))));
        }
        Map<String, List<Map<String, Object>>> before = snapshot();
        var request = request(HttpMethod.valueOf(route.method()), route.path());
        if (actor != Actor.NONE) request.header("Authorization", bearer(actor == Actor.BQL ? 1 : 2));
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(body);
        int expected = actor == Actor.NONE ? 401 : actor == Actor.BQL ? route.bql() : route.accountant();
        mvc.perform(request).andExpect(status().is(expected));
        if (expected == 401 || expected == 403) assertEquals(before, snapshot(), "Denied request must preserve every stored row");
    }

    private String bearer(long id) {
        var user = users.findById(id).orElseThrow();
        return "Bearer " + tokens.issue(new UserDto(id, user.getUsername(), user.getRoleCode()), user.getSessionChangedAt()).value();
    }

    private Map<String, List<Map<String, Object>>> snapshot() {
        Map<String, List<Map<String, Object>>> result = new LinkedHashMap<>();
        for (String table : TABLES) {
            String order = table.equals("billing_targets") || table.equals("utility_readings")
                    ? "billing_period_id,fee_type_id,apartment_id"
                    : table.equals("billing_period_fees") ? "billing_period_id,fee_type_id"
                    : table.equals("payment_voids") ? "payment_id" : "id";
            result.put(table, jdbc.queryForList("SELECT * FROM " + table + " ORDER BY " + order));
        }
        return result;
    }
}
