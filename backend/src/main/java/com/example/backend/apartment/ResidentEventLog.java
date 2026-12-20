package com.example.backend.apartment;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** HT3.13: lịch sử biến động nhân khẩu, chỉ thêm và đọc. */
@Component
public class ResidentEventLog {

    static final ZoneId LOCAL_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    static final int MAX_DETAIL_LENGTH = 500;

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public ResidentEventLog(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    LocalDate today() {
        return LocalDate.now(clock.withZone(LOCAL_ZONE));
    }

    LocalDate latestOccurredOn(long residentId, String eventType) {
        return jdbc.queryForObject("""
                SELECT MAX(occurred_on) FROM resident_events
                WHERE resident_id = ? AND event_type = ?
                """, LocalDate.class, residentId, eventType);
    }

    void record(Resident resident, String type, LocalDate occurredOn,
                String detail, long actorId) {
        jdbc.update("""
                INSERT INTO resident_events (resident_id, apartment_id, event_type,
                    occurred_on, detail, actor_id, recorded_at_utc)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, resident.getId(), resident.getApartmentId(), type,
                occurredOn, detail, actorId,
                LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC)
                        .truncatedTo(ChronoUnit.MICROS));
    }

    @Transactional(readOnly = true)
    public List<ResidentEvent> forApartment(long apartmentId) {
        return jdbc.query("""
                SELECT e.id, e.resident_id, r.full_name, e.event_type,
                       e.occurred_on, e.detail, e.recorded_at_utc
                FROM resident_events e
                JOIN residents r ON r.id = e.resident_id
                WHERE e.apartment_id = ?
                ORDER BY e.occurred_on DESC, e.id DESC
                """, (rs, row) -> new ResidentEvent(
                        rs.getLong("id"), rs.getLong("resident_id"),
                        rs.getString("full_name"), rs.getString("event_type"),
                        rs.getObject("occurred_on", LocalDate.class),
                        rs.getString("detail"),
                        rs.getObject("recorded_at_utc", LocalDateTime.class)
                                .toInstant(ZoneOffset.UTC)),
                apartmentId);
    }

    public record ResidentEvent(long id, long residentId, String residentName,
                                String eventType, LocalDate occurredOn,
                                String detail, java.time.Instant recordedAt) { }
}
