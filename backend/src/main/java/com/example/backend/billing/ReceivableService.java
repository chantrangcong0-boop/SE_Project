package com.example.backend.billing;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.example.backend.common.ApiException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class ReceivableService {
    private static final ZoneId BILLING_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String SELECT_RECEIVABLES = """
            SELECT r.*, a.code AS apartment_code, f.code AS fee_code, p.period_code
            FROM receivables r
            JOIN apartments a ON a.id = r.apartment_id
            JOIN fee_types f ON f.id = r.fee_type_id
            JOIN billing_periods p ON p.id = r.billing_period_id
            WHERE r.billing_period_id = ?
            """;
    private static final RowMapper<Receivable> RECEIVABLE = (rs, row) -> new Receivable(
            rs.getLong("id"), rs.getLong("billing_period_id"), rs.getString("period_code"),
            rs.getLong("fee_type_id"), rs.getString("fee_code"),
            rs.getLong("apartment_id"), rs.getString("apartment_code"),
            rs.getLong("fee_rate_id"), rs.getString("calculation_method"), rs.getBigDecimal("area_m2"),
            rs.getBigDecimal("quantity"), rs.getBigDecimal("unit_price_vnd"), rs.getBigDecimal("amount_vnd"), rs.getString("status"),
            rs.getObject("issued_at_utc", LocalDateTime.class).toInstant(ZoneOffset.UTC), rs.getLong("issued_by"));

    private final JdbcTemplate jdbc;
    private final Clock clock;

    ReceivableService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Preview preview(Long periodId, Long feeTypeId) {
        requireId("periodId", periodId);
        requireId("feeTypeId", feeTypeId);
        return calculate(periodId, feeTypeId, LocalDate.now(clock.withZone(BILLING_ZONE)));
    }

    @Transactional
    public List<Receivable> issue(Long periodId, Long feeTypeId, long issuedBy, String previewKey) {
        requireId("periodId", periodId);
        requireId("feeTypeId", feeTypeId);
        if (previewKey != null && !previewKey.matches("[0-9a-f]{64}")) {
            throw ApiException.validation("previewKey", "Mã đối chiếu bản tính không hợp lệ.");
        }
        // Scope edits and issuance serialize on the period before locking fees.
        requirePeriodFee(jdbc.queryForList("SELECT id FROM billing_periods WHERE id=? FOR UPDATE", Long.class, periodId));
        requirePeriodFee(jdbc.queryForList("SELECT id FROM fee_types WHERE id=? FOR UPDATE", Long.class, feeTypeId));
        // Serialize issuances for the same period and fee before reading existing receivables.
        requirePeriodFee(jdbc.queryForList("""
                SELECT fee_type_id FROM billing_period_fees
                WHERE billing_period_id = ? AND fee_type_id = ? FOR UPDATE
                """, Long.class, periodId, feeTypeId));
        Instant now = clock.instant();
        Preview preview = calculate(periodId, feeTypeId, now.atZone(BILLING_ZONE).toLocalDate());
        if (!preview.issues().isEmpty()) {
            throw conflict("INVALID_RECEIVABLES", "Có khoản phải thu không hợp lệ. Hãy xem lại bản tính trước.");
        }
        if (previewKey != null && !previewKey.equals(preview.previewKey())) {
            throw conflict("PREVIEW_CHANGED", "Giá hoặc dữ liệu tính phí đã thay đổi. Hãy xem trước lại để xác nhận.");
        }
        if (preview.items().isEmpty()) {
            throw conflict("NOTHING_TO_ISSUE", "Không có căn hộ nào phát sinh tiền cho loại phí này.");
        }
        LocalDateTime utc = LocalDateTime.ofInstant(now, ZoneOffset.UTC);
        List<Object[]> parameters = preview.items().stream()
                .map(item -> new Object[] {periodId, feeTypeId, item.apartmentId(), preview.rateId(),
                        preview.calculationMethod(), item.areaM2(), item.quantity(), preview.unitPriceVnd(),
                        item.amountVnd(), utc, issuedBy}).toList();
        try {
            jdbc.batchUpdate("""
                    INSERT INTO receivables (billing_period_id, fee_type_id, apartment_id, fee_rate_id,
                        calculation_method, area_m2, quantity, unit_price_vnd, amount_vnd, issued_at_utc,
                        issued_by, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNPAID')
                    """, parameters);
        } catch (DuplicateKeyException ex) {
            throw alreadyIssued();
        }
        return jdbc.query(SELECT_RECEIVABLES + " AND r.fee_type_id = ? ORDER BY a.code, r.id",
                RECEIVABLE, periodId, feeTypeId);
    }

    @Transactional(readOnly = true)
    public List<Receivable> list(Long periodId) {
        requireId("periodId", periodId);
        if (jdbc.queryForList("SELECT id FROM billing_periods WHERE id = ?", Long.class, periodId).isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PERIOD_NOT_FOUND", "Không tìm thấy kỳ thu.", "periodId");
        }
        return jdbc.query(SELECT_RECEIVABLES + " ORDER BY a.code, f.code, r.id", RECEIVABLE, periodId);
    }

    private Preview calculate(long periodId, long feeTypeId, LocalDate rateDate) {
        List<Configuration> configurations = jdbc.query("""
                SELECT p.period_code, p.status, f.code, f.calculation_method, f.active
                FROM billing_period_fees pf
                JOIN billing_periods p ON p.id = pf.billing_period_id
                JOIN fee_types f ON f.id = pf.fee_type_id
                WHERE pf.billing_period_id = ? AND pf.fee_type_id = ?
                """, (rs, row) -> new Configuration(rs.getString("period_code"), rs.getString("status"),
                        rs.getString("code"), rs.getString("calculation_method"), rs.getBoolean("active")),
                periodId, feeTypeId);
        requirePeriodFee(configurations);
        Configuration config = configurations.getFirst();
        if (!"OPEN".equals(config.periodStatus())) {
            throw conflict("PERIOD_CLOSED", "Kỳ thu đã đóng.");
        }
        if (!jdbc.queryForList("""
                SELECT id FROM receivables WHERE billing_period_id = ? AND fee_type_id = ? LIMIT 1
                """, Long.class, periodId, feeTypeId).isEmpty()) {
            throw alreadyIssued();
        }
        if (!config.feeActive()) {
            throw conflict("NOT_ISSUABLE", "Loại phí đã ngừng sử dụng.");
        }
        List<Rate> rates = jdbc.query("""
                SELECT id, unit_price_vnd FROM fee_rates WHERE fee_type_id = ? AND effective_from <= ?
                AND (effective_to IS NULL OR effective_to > ?) LIMIT 2
                """, (rs, row) -> new Rate(rs.getLong("id"), rs.getBigDecimal("unit_price_vnd")),
                feeTypeId, rateDate, rateDate);
        if (rates.isEmpty()) {
            throw conflict("RATE_NOT_EFFECTIVE", "Không có đơn giá hiệu lực tại ngày phát hành.");
        }
        if (rates.size() > 1) {
            throw conflict("RATE_AMBIGUOUS", "Có nhiều đơn giá hiệu lực tại ngày phát hành.");
        }
        Rate rate = rates.getFirst();
        List<Target> targets = jdbc.query("""
                SELECT a.id, a.code, a.area_m2 FROM billing_targets t JOIN apartments a ON a.id = t.apartment_id
                WHERE t.billing_period_id = ? AND t.fee_type_id = ? ORDER BY a.code, a.id
                """, (rs, row) -> new Target(rs.getLong("id"), rs.getString("code"), rs.getBigDecimal("area_m2")),
                periodId, feeTypeId);
        if (targets.isEmpty()) {
            throw conflict("NO_BILLING_TARGETS", "Kỳ và loại phí chưa có căn hộ áp dụng.");
        }
        List<Quote> items = new ArrayList<>();
        List<Issue> issues = new ArrayList<>();
        List<Skipped> skipped = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        boolean quantityBased = FeeCalculation.usesQuantity(config.method());
        Map<Long, BigDecimal> quantities = quantityBased
                ? quantities(config.method(), periodId, feeTypeId, rateDate) : Map.of();
        for (Target target : targets) {
            BigDecimal area = "per_m2".equals(config.method()) ? target.areaM2() : null;
            BigDecimal quantity = null;
            try {
                BigDecimal amount;
                if (quantityBased) {
                    quantity = quantities.get(target.id());
                    if (quantity == null && "per_unit".equals(config.method())) {
                        issues.add(new Issue(target.id(), target.code(), "quantity", "Chưa nhập chỉ số cho căn hộ."));
                        continue;
                    }
                    if (quantity == null || quantity.signum() == 0) {
                        skipped.add(new Skipped(target.id(), target.code(), "per_unit".equals(config.method())
                                ? "Chỉ số bằng 0, không phát sinh tiền." : "Không có xe đang gửi tại ngày phát hành."));
                        continue;
                    }
                    amount = FeeCalculation.quantityAmount(rate.price(), quantity);
                } else {
                    amount = FeeCalculation.amount(config.method(), rate.price(), area);
                }
                items.add(new Quote(target.id(), target.code(), area, quantity, amount));
                total = total.add(amount);
            } catch (ApiException ex) {
                issues.add(new Issue(target.id(), target.code(), ex.getField(), ex.getMessage()));
            }
        }
        return new Preview(periodId, config.periodCode(), feeTypeId, config.feeCode(), config.method(),
                rateDate, rate.id(), rate.price(), items, issues, skipped, total);
    }

    /** HT3.12: chỉ số đã nhập (per_unit) hoặc số xe đang gửi tại ngày phát hành (per_motor, per_car). */
    private Map<Long, BigDecimal> quantities(String method, long periodId, long feeTypeId, LocalDate rateDate) {
        Map<Long, BigDecimal> result = new HashMap<>();
        if ("per_unit".equals(method)) {
            jdbc.query("""
                    SELECT apartment_id, quantity FROM utility_readings WHERE billing_period_id = ? AND fee_type_id = ?
                    """, rs -> {
                        result.put(rs.getLong("apartment_id"), rs.getBigDecimal("quantity"));
                    }, periodId, feeTypeId);
        } else {
            jdbc.query("""
                    SELECT apartment_id, COUNT(DISTINCT plate_key) AS vehicles FROM vehicles
                    WHERE vehicle_type = ? AND registered_on <= ? AND (removed_on IS NULL OR removed_on > ?)
                    GROUP BY apartment_id
                    """, rs -> {
                        result.put(rs.getLong("apartment_id"), BigDecimal.valueOf(rs.getLong("vehicles")));
                    }, "per_car".equals(method) ? "CAR" : "MOTORBIKE", rateDate, rateDate);
        }
        return result;
    }

    private static void requireId(String field, Long id) {
        if (id == null || id <= 0) {
            throw ApiException.validation(field, "Mã định danh phải là số nguyên dương.");
        }
    }

    private static void requirePeriodFee(List<?> rows) {
        if (rows.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PERIOD_FEE_NOT_FOUND",
                    "Không tìm thấy loại phí áp dụng cho kỳ đã chọn.", null);
        }
    }

    private static ApiException alreadyIssued() {
        return conflict("ALREADY_ISSUED", "Khoản phải thu cho kỳ và loại phí này đã được phát hành.");
    }

    private static ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message, null);
    }

    record Preview(long periodId, String periodCode, long feeTypeId, String feeCode, String calculationMethod,
            LocalDate rateDate, long rateId, BigDecimal unitPriceVnd, List<Quote> items,
            List<Issue> issues, List<Skipped> skipped, BigDecimal totalVnd) {
        @JsonProperty("previewKey")
        public String previewKey() {
            StringBuilder values = new StringBuilder().append(periodId).append('|').append(feeTypeId)
                    .append('|').append(calculationMethod).append('|').append(rateDate).append('|').append(rateId)
                    .append('|').append(unitPriceVnd.toPlainString());
            for (Quote item : items) {
                values.append('|').append(item.apartmentId()).append(':').append(item.areaM2())
                        .append(':').append(item.amountVnd().toPlainString());
                if (item.quantity() != null) {
                    values.append(':').append(item.quantity().toPlainString());
                }
            }
            for (Skipped apartment : skipped) {
                values.append("|skipped:").append(apartment.apartmentId());
            }
            try {
                byte[] digest = MessageDigest.getInstance("SHA-256")
                        .digest(values.toString().getBytes(StandardCharsets.UTF_8));
                return HexFormat.of().formatHex(digest);
            } catch (NoSuchAlgorithmException ex) {
                throw new IllegalStateException("SHA-256 is unavailable", ex);
            }
        }

        @JsonProperty("totalVndExact")
        public String totalVndExact() { return totalVnd.toPlainString(); }
    }
    record Quote(long apartmentId, String apartmentCode, BigDecimal areaM2, BigDecimal quantity,
            BigDecimal amountVnd) {
        @JsonProperty("amountVndExact")
        public String amountVndExact() { return amountVnd.toPlainString(); }
    }
    record Issue(long apartmentId, String apartmentCode, String field, String message) { }
    record Skipped(long apartmentId, String apartmentCode, String reason) { }
    record Receivable(long id, long periodId, String periodCode, long feeTypeId, String feeCode,
            long apartmentId, String apartmentCode, long rateId, String calculationMethod, BigDecimal areaM2,
            BigDecimal quantity, BigDecimal unitPriceVnd, BigDecimal amountVnd, String status, Instant issuedAt, long issuedBy) {
        @JsonProperty("amountVndExact")
        public String amountVndExact() { return amountVnd.toPlainString(); }
    }
    private record Configuration(String periodCode, String periodStatus, String feeCode, String method,
            boolean feeActive) { }
    private record Rate(long id, BigDecimal price) { }
    private record Target(long id, String code, BigDecimal areaM2) { }
}
