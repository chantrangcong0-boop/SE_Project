package com.example.backend.billing;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.ApiException;
import com.fasterxml.jackson.annotation.JsonProperty;

/** HT3.12: chỉ số điện, nước... theo căn hộ trong kỳ, dùng cho loại phí per_unit. */
@Service
class UtilityReadingService {
    private final JdbcTemplate jdbc;
    private final Clock clock;

    UtilityReadingService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Reading> list(long periodId, long feeTypeId) {
        requirePerUnitFee(periodId, feeTypeId, false);
        return readings(periodId, feeTypeId);
    }

    @Transactional
    public List<Reading> save(long periodId, long feeTypeId, ReadingsInput input, long actorId) {
        if (input == null || input.readings() == null || input.readings().isEmpty()) {
            throw ApiException.validation("readings", "Nhập ít nhất một chỉ số.");
        }
        requirePerUnitFee(periodId, feeTypeId, true);
        if (!jdbc.queryForList("SELECT id FROM receivables WHERE billing_period_id = ? AND fee_type_id = ? LIMIT 1",
                Long.class, periodId, feeTypeId).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_ISSUED",
                    "Loại phí đã phát hành trong kỳ, không sửa chỉ số được nữa.", null);
        }
        Set<Long> targets = new HashSet<>(jdbc.queryForList(
                "SELECT apartment_id FROM billing_targets WHERE billing_period_id = ? AND fee_type_id = ?",
                Long.class, periodId, feeTypeId));
        Set<Long> seen = new HashSet<>();
        LocalDateTime now = LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
        for (ReadingInput reading : input.readings()) {
            if (reading == null || reading.apartmentId() == null || !seen.add(reading.apartmentId())) {
                throw ApiException.validation("readings", "Mỗi căn hộ chỉ nhập một chỉ số.");
            }
            if (!targets.contains(reading.apartmentId())) {
                throw ApiException.validation("readings", "Có căn hộ không thuộc phạm vi thu của loại phí này.");
            }
            BigDecimal quantity = quantity(reading.quantity());
            int updated = jdbc.update("""
                    UPDATE utility_readings SET quantity = ?, recorded_by = ?, recorded_at_utc = ?
                    WHERE billing_period_id = ? AND fee_type_id = ? AND apartment_id = ?
                    """, quantity, actorId, now, periodId, feeTypeId, reading.apartmentId());
            if (updated == 0) {
                jdbc.update("""
                        INSERT INTO utility_readings (billing_period_id, fee_type_id, apartment_id, quantity,
                            recorded_by, recorded_at_utc) VALUES (?, ?, ?, ?, ?, ?)
                        """, periodId, feeTypeId, reading.apartmentId(), quantity, actorId, now);
            }
        }
        return readings(periodId, feeTypeId);
    }

    private List<Reading> readings(long periodId, long feeTypeId) {
        return jdbc.query("""
                SELECT t.apartment_id, a.code, r.quantity FROM billing_targets t
                JOIN apartments a ON a.id = t.apartment_id
                LEFT JOIN utility_readings r ON r.billing_period_id = t.billing_period_id
                    AND r.fee_type_id = t.fee_type_id AND r.apartment_id = t.apartment_id
                WHERE t.billing_period_id = ? AND t.fee_type_id = ? ORDER BY a.code, a.id
                """, (rs, row) -> new Reading(rs.getLong("apartment_id"), rs.getString("code"),
                rs.getBigDecimal("quantity")), periodId, feeTypeId);
    }

    private void requirePerUnitFee(long periodId, long feeTypeId, boolean lock) {
        if (periodId <= 0 || feeTypeId <= 0) {
            throw ApiException.validation("periodId", "Mã định danh phải là số nguyên dương.");
        }
        if (lock) {
            // Khóa cùng thứ tự với ReceivableService.issue (kỳ, loại phí, phí trong kỳ) để không deadlock.
            jdbc.queryForList("SELECT id FROM billing_periods WHERE id = ? FOR UPDATE", Long.class, periodId);
            jdbc.queryForList("SELECT id FROM fee_types WHERE id = ? FOR UPDATE", Long.class, feeTypeId);
        }
        List<String[]> rows = jdbc.query("""
                SELECT p.status, f.calculation_method FROM billing_period_fees pf
                JOIN billing_periods p ON p.id = pf.billing_period_id JOIN fee_types f ON f.id = pf.fee_type_id
                WHERE pf.billing_period_id = ? AND pf.fee_type_id = ?
                """ + (lock ? " FOR UPDATE" : ""), (rs, row) -> new String[] {rs.getString(1), rs.getString(2)},
                periodId, feeTypeId);
        if (rows.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PERIOD_FEE_NOT_FOUND",
                    "Không tìm thấy loại phí trong kỳ thu.", null);
        }
        if (!"per_unit".equals(rows.getFirst()[1])) {
            throw new ApiException(HttpStatus.CONFLICT, "NOT_METERED_FEE", "Loại phí này không tính theo chỉ số.", null);
        }
        if (lock && !"OPEN".equals(rows.getFirst()[0])) {
            throw new ApiException(HttpStatus.CONFLICT, "PERIOD_CLOSED", "Kỳ thu đã đóng.", null);
        }
    }

    private static BigDecimal quantity(String value) {
        if (value == null || !value.matches("(0|[1-9][0-9]{0,7})(\\.[0-9]{1,2})?")) {
            throw ApiException.validation("readings", "Chỉ số là số không âm, tối đa 2 chữ số thập phân.");
        }
        return new BigDecimal(value);
    }

    record ReadingsInput(List<ReadingInput> readings) { }
    record ReadingInput(Long apartmentId, String quantity) { }
    record Reading(long apartmentId, String apartmentCode, BigDecimal quantity) {
        @JsonProperty("quantity")
        public String quantityExact() { return quantity == null ? null : quantity.stripTrailingZeros().toPlainString(); }
    }
}
