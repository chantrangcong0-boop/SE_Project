package com.example.backend.billing;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import com.example.backend.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class PaymentReadService {
    private static final String BALANCES = """
            SELECT r.id, r.billing_period_id, p.period_code, r.fee_type_id, f.code AS fee_code,
                   r.apartment_id, a.code AS apartment_code, r.amount_vnd,
                   COALESCE((SELECT SUM(pay.amount_vnd)
                             FROM receivable_payments pay
                             LEFT JOIN payment_voids v ON v.payment_id = pay.id
                             WHERE pay.receivable_id = r.id AND v.payment_id IS NULL), 0) AS paid_vnd
            FROM receivables r
            JOIN billing_periods p ON p.id = r.billing_period_id
            JOIN fee_types f ON f.id = r.fee_type_id
            JOIN apartments a ON a.id = r.apartment_id
            """;

    private final JdbcTemplate jdbc;

    PaymentReadService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Balance> balances(Long periodId) {
        periodCode(periodId);
        return periodBalances(periodId);
    }

    String periodCode(Long periodId) {
        requireId("periodId", periodId);
        return jdbc.queryForList("SELECT period_code FROM billing_periods WHERE id = ?", String.class, periodId)
                .stream().findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PERIOD_NOT_FOUND",
                        "Không tìm thấy kỳ thu.", "periodId"));
    }

    List<Balance> periodBalances(long periodId) {
        return jdbc.query(BALANCES + "WHERE r.billing_period_id = ? ORDER BY a.code, f.code, r.id",
                PaymentReadService::balance, periodId);
    }

    String apartmentCode(Long apartmentId) {
        requireId("apartmentId", apartmentId);
        return jdbc.queryForList("SELECT code FROM apartments WHERE id = ?", String.class, apartmentId)
                .stream().findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND",
                        "Không tìm thấy căn hộ.", "apartmentId"));
    }

    List<Balance> apartmentBalances(long apartmentId) {
        return jdbc.query(BALANCES + "WHERE r.apartment_id = ? ORDER BY p.period_code, f.code, r.id",
                PaymentReadService::balance, apartmentId);
    }

    private static Balance balance(ResultSet rs, int row) throws SQLException {
        BigDecimal amount = rs.getBigDecimal("amount_vnd");
        BigDecimal paid = rs.getBigDecimal("paid_vnd");
        return new Balance(rs.getLong("id"), rs.getLong("billing_period_id"), rs.getString("period_code"),
                rs.getLong("fee_type_id"), rs.getString("fee_code"), rs.getLong("apartment_id"),
                rs.getString("apartment_code"), amount.toPlainString(), paid.toPlainString(),
                amount.subtract(paid).toPlainString(), paymentStatus(amount, paid));
    }

    public List<HistoryEntry> history(Long receivableId) {
        requireId("receivableId", receivableId);
        if (jdbc.queryForList("SELECT id FROM receivables WHERE id = ?", Long.class, receivableId).isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "RECEIVABLE_NOT_FOUND",
                    "Không tìm thấy khoản phải thu.", "receivableId");
        }

        return jdbc.query("""
                SELECT pay.id, pay.receivable_id, pay.receipt_code, pay.amount_vnd, pay.paid_after_vnd,
                       pay.recorded_at_utc, pay.recorded_by, u.username, pay.payment_method,
                       v.voided_at_utc, v.voided_by, v.reason AS void_reason,
                       r.amount_vnd AS receivable_amount_vnd
                FROM receivable_payments pay
                JOIN receivables r ON r.id = pay.receivable_id
                JOIN app_users u ON u.id = pay.recorded_by
                LEFT JOIN payment_voids v ON v.payment_id = pay.id
                WHERE pay.receivable_id = ?
                ORDER BY pay.recorded_at_utc, pay.id
                """, (rs, row) -> new HistoryEntry(rs.getLong("id"), rs.getLong("receivable_id"),
                rs.getString("receipt_code"), rs.getBigDecimal("amount_vnd").toPlainString(),
                rs.getBigDecimal("paid_after_vnd").toPlainString(), remainingAfter(rs),
                recordedAt(rs), rs.getLong("recorded_by"), rs.getString("username"),
                rs.getString("payment_method"), rs.getObject("voided_by") != null, voidedAt(rs),
                rs.getObject("voided_by", Long.class), rs.getString("void_reason")), receivableId);
    }

    public Receipt receipt(Long paymentId) {
        requireId("paymentId", paymentId);
        return jdbc.query("""
                SELECT pay.id, pay.receivable_id, pay.receipt_code, pay.amount_vnd, pay.paid_after_vnd,
                       pay.recorded_at_utc, pay.recorded_by, u.username, pay.payment_method,
                       v.voided_at_utc, v.voided_by, v.reason AS void_reason, pay.note,
                       r.amount_vnd AS receivable_amount_vnd, r.billing_period_id, p.period_code,
                       r.fee_type_id, f.code AS fee_code, r.apartment_id, a.code AS apartment_code
                FROM receivable_payments pay
                JOIN receivables r ON r.id = pay.receivable_id
                JOIN billing_periods p ON p.id = r.billing_period_id
                JOIN fee_types f ON f.id = r.fee_type_id
                JOIN apartments a ON a.id = r.apartment_id
                JOIN app_users u ON u.id = pay.recorded_by
                LEFT JOIN payment_voids v ON v.payment_id = pay.id
                WHERE pay.id = ?
                """, (rs, row) -> new Receipt(rs.getLong("id"), rs.getLong("receivable_id"),
                rs.getString("receipt_code"), rs.getLong("billing_period_id"), rs.getString("period_code"),
                rs.getLong("fee_type_id"), rs.getString("fee_code"), rs.getLong("apartment_id"),
                rs.getString("apartment_code"), rs.getBigDecimal("receivable_amount_vnd").toPlainString(),
                rs.getBigDecimal("amount_vnd").toPlainString(), rs.getBigDecimal("paid_after_vnd").toPlainString(),
                remainingAfter(rs), recordedAt(rs), rs.getLong("recorded_by"), rs.getString("username"),
                rs.getString("note"), rs.getString("payment_method"), rs.getObject("voided_by") != null, voidedAt(rs),
                rs.getObject("voided_by", Long.class), rs.getString("void_reason")), paymentId).stream().findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND",
                        "Không tìm thấy giao dịch thanh toán.", "paymentId"));
    }

    private static void requireId(String field, Long id) {
        if (id == null || id <= 0) {
            throw ApiException.validation(field, "Mã định danh phải là số nguyên dương.");
        }
    }

    private static PaymentStatus paymentStatus(BigDecimal amount, BigDecimal paid) {
        if (paid.signum() == 0) return PaymentStatus.UNPAID;
        return paid.compareTo(amount) < 0 ? PaymentStatus.PARTIALLY_PAID : PaymentStatus.PAID;
    }

    private static String remainingAfter(ResultSet rs) throws SQLException {
        return rs.getBigDecimal("receivable_amount_vnd").subtract(rs.getBigDecimal("paid_after_vnd")).toPlainString();
    }

    private static Instant recordedAt(ResultSet rs) throws SQLException {
        return rs.getObject("recorded_at_utc", LocalDateTime.class).toInstant(ZoneOffset.UTC);
    }

    private static Instant voidedAt(ResultSet rs) throws SQLException {
        LocalDateTime timestamp = rs.getObject("voided_at_utc", LocalDateTime.class);
        return timestamp == null ? null : timestamp.toInstant(ZoneOffset.UTC);
    }

    enum PaymentStatus { UNPAID, PARTIALLY_PAID, PAID }

    record Balance(long receivableId, long periodId, String periodCode, long feeTypeId, String feeCode,
                   long apartmentId, String apartmentCode, String receivableAmountVndExact, String paidVndExact,
                   String remainingVndExact, PaymentStatus paymentStatus) { }

    record HistoryEntry(long paymentId, long receivableId, String receiptCode, String paymentAmountVndExact,
                        String paidAfterVndExact, String remainingAfterVndExact, Instant recordedAt, long recordedBy,
                        String recordedByUsername, String paymentMethod, boolean voided, Instant voidedAt,
                        Long voidedBy, String voidReason) { }

    record Receipt(long paymentId, long receivableId, String receiptCode, long periodId, String periodCode,
                   long feeTypeId, String feeCode, long apartmentId, String apartmentCode,
                   String receivableAmountVndExact, String paymentAmountVndExact, String paidAfterVndExact,
                   String remainingAfterVndExact, Instant recordedAt, long recordedBy, String recordedByUsername,
                   String note, String paymentMethod, boolean voided, Instant voidedAt, Long voidedBy,
                   String voidReason) { }
}
