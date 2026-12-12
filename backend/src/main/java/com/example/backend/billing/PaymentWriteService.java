package com.example.backend.billing;

import java.math.BigDecimal;
import java.sql.Statement;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import com.example.backend.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
class PaymentWriteService {
    private final JdbcTemplate jdbc;
    private final Clock clock;

    PaymentWriteService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Payment record(long receivableId, BigDecimal amount, String requestId, String method, String note, long actorId) {
        BigDecimal original = lockReceivable(receivableId);
        if (!jdbc.queryForList("""
                SELECT id FROM receivable_payments WHERE receivable_id = ? AND client_request_id = ?
                """, Long.class, receivableId, requestId).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PAYMENT_REQUEST",
                    "Mã yêu cầu đã được ghi cho khoản phải thu này.", "clientRequestId");
        }
        BigDecimal paid = activePaid(receivableId);
        BigDecimal paidAfter = paid.add(amount);
        BigDecimal remaining = original.subtract(paidAfter);
        if (remaining.signum() < 0) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_EXCEEDS_BALANCE",
                    "Tiền thu vượt số còn nợ.", "amountVndExact");
        }

        String receipt = "PT-" + UUID.randomUUID();
        LocalDateTime recordedAt = LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
        var keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO receivable_payments
                        (receivable_id, receipt_code, amount_vnd, paid_after_vnd, client_request_id,
                         recorded_at_utc, recorded_by, note, payment_method)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, receivableId);
            statement.setString(2, receipt);
            statement.setBigDecimal(3, amount);
            statement.setBigDecimal(4, paidAfter);
            statement.setString(5, requestId);
            statement.setObject(6, recordedAt);
            statement.setLong(7, actorId);
            statement.setString(8, note);
            statement.setString(9, method);
            return statement;
        }, keys);
        long paymentId = keys.getKey().longValue();
        return new Payment(paymentId, receipt, method, original.toPlainString(), amount.toPlainString(),
                paidAfter.toPlainString(), remaining.toPlainString(),
                remaining.signum() == 0 ? "PAID" : "PARTIALLY_PAID");
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public VoidedPayment voidPayment(long paymentId, String reason, long actorId) {
        long receivableId = jdbc.queryForList("SELECT receivable_id FROM receivable_payments WHERE id=?",
                Long.class, paymentId).stream().findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND",
                        "Không tìm thấy lần thu.", "paymentId"));
        BigDecimal original = lockReceivable(receivableId);
        // The period-fee lock serializes writes and voids. The payment ledger is insert-only
        // and the runtime account cannot take a MySQL FOR UPDATE lock on it.
        if (!jdbc.queryForList("SELECT payment_id FROM payment_voids WHERE payment_id=?", Long.class, paymentId).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_ALREADY_VOIDED", "Lần thu đã bị hủy.", "paymentId");
        }
        var now = clock.instant().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        jdbc.update("""
                INSERT INTO payment_voids (payment_id, reason, voided_by, voided_at_utc) VALUES (?, ?, ?, ?)
                """, paymentId, reason, actorId, LocalDateTime.ofInstant(now, ZoneOffset.UTC));
        BigDecimal paid = activePaid(receivableId);
        return new VoidedPayment(paymentId, true, now, actorId, paid.toPlainString(),
                original.subtract(paid).toPlainString());
    }

    private BigDecimal lockReceivable(long receivableId) {
        // Take the period-fee lock with the existing grant and read the current ledger after acquiring it.
        return jdbc.query("""
                SELECT r.amount_vnd
                FROM billing_period_fees pf
                JOIN receivables r ON r.billing_period_id = pf.billing_period_id AND r.fee_type_id = pf.fee_type_id
                WHERE r.id = ?
                FOR UPDATE OF pf
                """, (rs, row) -> rs.getBigDecimal("amount_vnd"), receivableId).stream().findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RECEIVABLE_NOT_FOUND",
                        "Không tìm thấy khoản phải thu.", "receivableId"));
    }

    private BigDecimal activePaid(long receivableId) {
        return jdbc.queryForObject("""
                SELECT COALESCE(SUM(p.amount_vnd), 0) FROM receivable_payments p
                WHERE p.receivable_id = ? AND NOT EXISTS (
                    SELECT 1 FROM payment_voids v WHERE v.payment_id = p.id)
                """, BigDecimal.class, receivableId);
    }

    record VoidedPayment(long paymentId, boolean voided, java.time.Instant voidedAt, long voidedBy,
                         String paidVndExact, String remainingVndExact) { }

    record Payment(long paymentId, String receiptCode, String paymentMethod, String receivableAmountVndExact,
                   String paymentAmountVndExact, String paidVndExact, String remainingVndExact,
                   String paymentStatus) { }
}
