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
    private final JdbcTemplate jdbc;

    PaymentReadService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Balance> balances(Long periodId) {
        requireId("periodId", periodId);
        if (jdbc.queryForList("SELECT id FROM billing_periods WHERE id = ?", Long.class, periodId).isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PERIOD_NOT_FOUND", "Không tìm thấy kỳ thu.", "periodId");
        }

        return jdbc.query("""
                SELECT r.id, r.billing_period_id, p.period_code, r.fee_type_id, f.code AS fee_code,
                       r.apartment_id, a.code AS apartment_code, r.amount_vnd,
                       COALESCE((SELECT SUM(pay.amount_vnd)
                                 FROM receivable_payments pay WHERE pay.receivable_id = r.id), 0) AS paid_vnd
                FROM receivables r
                JOIN billing_periods p ON p.id = r.billing_period_id
                JOIN fee_types f ON f.id = r.fee_type_id
                JOIN apartments a ON a.id = r.apartment_id
                WHERE r.billing_period_id = ?
                ORDER BY a.code, f.code, r.id
                """, (rs, row) -> {
            BigDecimal amount = rs.getBigDecimal("amount_vnd");
            BigDecimal paid = rs.getBigDecimal("paid_vnd");
            return new Balance(rs.getLong("id"), rs.getLong("billing_period_id"), rs.getString("period_code"),
                    rs.getLong("fee_type_id"), rs.getString("fee_code"), rs.getLong("apartment_id"),
                    rs.getString("apartment_code"), amount.toPlainString(), paid.toPlainString(),
                    amount.subtract(paid).toPlainString(), paymentStatus(amount, paid));
        }, periodId);
    }

    public List<HistoryEntry> history(Long receivableId) {
        requireId("receivableId", receivableId);
        if (jdbc.queryForList("SELECT id FROM receivables WHERE id = ?", Long.class, receivableId).isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "RECEIVABLE_NOT_FOUND",
                    "Không tìm thấy khoản phải thu.", "receivableId");
        }

        return jdbc.query("""
                SELECT pay.id, pay.receivable_id, pay.receipt_code, pay.amount_vnd, pay.paid_after_vnd,
                       pay.recorded_at_utc, pay.recorded_by, u.username,
                       r.amount_vnd AS receivable_amount_vnd
                FROM receivable_payments pay
                JOIN receivables r ON r.id = pay.receivable_id
                JOIN app_users u ON u.id = pay.recorded_by
                WHERE pay.receivable_id = ?
                ORDER BY pay.recorded_at_utc, pay.id
                """, (rs, row) -> new HistoryEntry(rs.getLong("id"), rs.getLong("receivable_id"),
                rs.getString("receipt_code"), rs.getBigDecimal("amount_vnd").toPlainString(),
                rs.getBigDecimal("paid_after_vnd").toPlainString(), remainingAfter(rs),
                recordedAt(rs), rs.getLong("recorded_by"), rs.getString("username")), receivableId);
    }

    public Receipt receipt(Long paymentId) {
        requireId("paymentId", paymentId);
        return jdbc.query("""
                SELECT pay.id, pay.receivable_id, pay.receipt_code, pay.amount_vnd, pay.paid_after_vnd,
                       pay.recorded_at_utc, pay.recorded_by, u.username, pay.note,
                       r.amount_vnd AS receivable_amount_vnd, r.billing_period_id, p.period_code,
                       r.fee_type_id, f.code AS fee_code, r.apartment_id, a.code AS apartment_code
                FROM receivable_payments pay
                JOIN receivables r ON r.id = pay.receivable_id
                JOIN billing_periods p ON p.id = r.billing_period_id
                JOIN fee_types f ON f.id = r.fee_type_id
                JOIN apartments a ON a.id = r.apartment_id
                JOIN app_users u ON u.id = pay.recorded_by
                WHERE pay.id = ?
                """, (rs, row) -> new Receipt(rs.getLong("id"), rs.getLong("receivable_id"),
                rs.getString("receipt_code"), rs.getLong("billing_period_id"), rs.getString("period_code"),
                rs.getLong("fee_type_id"), rs.getString("fee_code"), rs.getLong("apartment_id"),
                rs.getString("apartment_code"), rs.getBigDecimal("receivable_amount_vnd").toPlainString(),
                rs.getBigDecimal("amount_vnd").toPlainString(), rs.getBigDecimal("paid_after_vnd").toPlainString(),
                remainingAfter(rs), recordedAt(rs), rs.getLong("recorded_by"), rs.getString("username"),
                rs.getString("note")), paymentId).stream().findFirst()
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

    enum PaymentStatus { UNPAID, PARTIALLY_PAID, PAID }

    record Balance(long receivableId, long periodId, String periodCode, long feeTypeId, String feeCode,
                   long apartmentId, String apartmentCode, String receivableAmountVndExact, String paidVndExact,
                   String remainingVndExact, PaymentStatus paymentStatus) { }

    record HistoryEntry(long paymentId, long receivableId, String receiptCode, String paymentAmountVndExact,
                        String paidAfterVndExact, String remainingAfterVndExact, Instant recordedAt, long recordedBy,
                        String recordedByUsername) { }

    record Receipt(long paymentId, long receivableId, String receiptCode, long periodId, String periodCode,
                   long feeTypeId, String feeCode, long apartmentId, String apartmentCode,
                   String receivableAmountVndExact, String paymentAmountVndExact, String paidAfterVndExact,
                   String remainingAfterVndExact, Instant recordedAt, long recordedBy, String recordedByUsername,
                   String note) { }
}
