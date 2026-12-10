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
    public Payment record(long receivableId, BigDecimal amount, String requestId, String note, long actorId) {
        // Take the period-fee lock with the existing grant and read the current ledger after acquiring it.
        BigDecimal original = jdbc.query("""
                SELECT r.amount_vnd
                FROM billing_period_fees pf
                JOIN receivables r ON r.billing_period_id = pf.billing_period_id AND r.fee_type_id = pf.fee_type_id
                WHERE r.id = ?
                FOR UPDATE OF pf
                """, (rs, row) -> rs.getBigDecimal("amount_vnd"), receivableId).stream().findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RECEIVABLE_NOT_FOUND",
                        "Không tìm thấy khoản phải thu.", "receivableId"));
        if (!jdbc.queryForList("""
                SELECT id FROM receivable_payments WHERE receivable_id = ? AND client_request_id = ?
                """, Long.class, receivableId, requestId).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PAYMENT_REQUEST",
                    "Mã yêu cầu đã được ghi cho khoản phải thu này.", "clientRequestId");
        }
        BigDecimal paid = jdbc.queryForObject("""
                SELECT COALESCE(SUM(amount_vnd), 0) FROM receivable_payments WHERE receivable_id = ?
                """, BigDecimal.class, receivableId);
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
                         recorded_at_utc, recorded_by, note)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, receivableId);
            statement.setString(2, receipt);
            statement.setBigDecimal(3, amount);
            statement.setBigDecimal(4, paidAfter);
            statement.setString(5, requestId);
            statement.setObject(6, recordedAt);
            statement.setLong(7, actorId);
            statement.setString(8, note);
            return statement;
        }, keys);
        long paymentId = keys.getKey().longValue();
        return new Payment(paymentId, receipt, original.toPlainString(), amount.toPlainString(),
                paidAfter.toPlainString(), remaining.toPlainString(),
                remaining.signum() == 0 ? "PAID" : "PARTIALLY_PAID");
    }

    record Payment(long paymentId, String receiptCode, String receivableAmountVndExact,
                   String paymentAmountVndExact, String paidVndExact, String remainingVndExact,
                   String paymentStatus) { }
}
