package com.example.backend.common;

import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;

/**
 * QĐ-V2-07: a write carries the {@code version} the user read. The server compares it with the locked row,
 * bumps it only when something changes and answers 409 {@code STALE_DATA} when someone else saved first.
 */
public final class RowVersion {
    public static final String STALE_DATA = "STALE_DATA";
    private static final Set<String> TABLES = Set.of("apartments", "residents", "fee_types", "billing_periods");

    private RowVersion() { }

    /** Reads the required {@code version} field: a non-negative whole number, otherwise 400 on {@code version}. */
    public static int required(JsonNode value) {
        if (value == null || !value.isIntegralNumber() || !value.canConvertToInt() || value.intValue() < 0) {
            throw ApiException.validation("version", "Cần phiên bản dữ liệu đã đọc (số nguyên không âm) để lưu thay đổi.");
        }
        return value.intValue();
    }

    /** Compares the version of a row already locked in this transaction. */
    public static void check(int current, int expected) {
        if (current != expected) {
            throw stale();
        }
    }

    /** Raises the version of one row, guarded by the version the user read. */
    public static void bump(JdbcTemplate jdbc, String table, long id, int expected) {
        if (!TABLES.contains(table)) {
            throw new IllegalArgumentException("Bảng không dùng phiên bản: " + table);
        }
        if (jdbc.update("UPDATE " + table + " SET version = version + 1 WHERE id = ? AND version = ?", id, expected) == 0) {
            throw stale();
        }
    }

    public static ApiException stale() {
        return new ApiException(HttpStatus.CONFLICT, STALE_DATA,
                "Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu.", null);
    }
}
