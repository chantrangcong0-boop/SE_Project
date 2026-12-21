package com.example.backend.apartment;

import java.sql.Statement;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.ApiException;

import tools.jackson.databind.JsonNode;

/** HT3.13: tạm trú, tạm vắng của cư dân. */
@Service
public class ResidentRegistrationService {

    private static final Set<String> KINDS = Set.of("TEMP_RESIDENCE", "TEMP_ABSENCE");
    private static final DateTimeFormatter VN_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final String SELECT = """
            SELECT g.id, g.resident_id, r.full_name, r.apartment_id, g.kind, g.starts_on,
                   g.ends_on, g.address, g.reason, g.created_at_utc
            FROM resident_registrations g
            JOIN residents r ON r.id = g.resident_id
            """;
    private static final RowMapper<Registration> ROW = (rs, row) -> new Registration(
            rs.getLong("id"), rs.getLong("resident_id"), rs.getString("full_name"),
            rs.getLong("apartment_id"), rs.getString("kind"),
            rs.getObject("starts_on", LocalDate.class), rs.getObject("ends_on", LocalDate.class),
            rs.getString("address"), rs.getString("reason"),
            rs.getObject("created_at_utc", LocalDateTime.class).toInstant(ZoneOffset.UTC));

    private final JdbcTemplate jdbc;
    private final ApartmentRepository apartments;
    private final ResidentRepository residents;
    private final ResidentEventLog events;
    private final Clock clock;

    public ResidentRegistrationService(JdbcTemplate jdbc, ApartmentRepository apartments,
            ResidentRepository residents, ResidentEventLog events, Clock clock) {
        this.jdbc = jdbc;
        this.apartments = apartments;
        this.residents = residents;
        this.events = events;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Registration> forApartment(long apartmentId) {
        requireApartment(apartmentId);
        return jdbc.query(SELECT + " WHERE r.apartment_id = ? ORDER BY g.starts_on DESC, g.id DESC",
                ROW, apartmentId);
    }

    @Transactional
    public Registration create(long residentId, JsonNode body, long actorId) {
        validateBody(body, Set.of("kind", "startsOn", "endsOn", "address", "reason"));
        JsonNode kindNode = body.get("kind");
        if (kindNode == null || !kindNode.isString() || !KINDS.contains(kindNode.asString())) {
            throw ApiException.validation("kind", "Chọn tạm trú (TEMP_RESIDENCE) hoặc tạm vắng (TEMP_ABSENCE).");
        }
        String kind = kindNode.asString();
        LocalDate startsOn = ResidentService.readDate(body.get("startsOn"), "startsOn", "Ngày bắt đầu");
        LocalDate endsOn = body.has("endsOn") && !body.get("endsOn").isNull()
                ? ResidentService.readDate(body.get("endsOn"), "endsOn", "Ngày kết thúc") : null;
        if (endsOn != null && !endsOn.isAfter(startsOn)) {
            throw ApiException.validation("endsOn",
                    "Ngày kết thúc phải sau ngày bắt đầu. Nếu chỉ một ngày, hãy chọn ngày hôm sau.");
        }
        String address = optionalText(body.get("address"), "address", 255, "Địa chỉ tối đa 255 ký tự.");
        String reason = optionalText(body.get("reason"), "reason", ResidentEventLog.MAX_DETAIL_LENGTH,
                "Lý do tối đa " + ResidentEventLog.MAX_DETAIL_LENGTH + " ký tự.");
        if (reason == null) {
            throw ApiException.validation("reason", "Vui lòng nhập lý do.");
        }

        long apartmentId = residents.findApartmentIdById(residentId)
                .orElseThrow(ResidentRegistrationService::residentNotFound);
        apartments.findOneById(apartmentId).orElseThrow(ResidentRegistrationService::residentNotFound);
        Resident resident = residents.findLockedById(residentId)
                .orElseThrow(ResidentRegistrationService::residentNotFound);
        if (!resident.isActive()) {
            throw new ApiException(HttpStatus.CONFLICT, "RESIDENT_ALREADY_MOVED_OUT", "Cư dân đã chuyển đi.", null);
        }
        if (resident.getMovedInOn() != null && startsOn.isBefore(resident.getMovedInOn())) {
            throw ApiException.validation("startsOn",
                    "Ngày bắt đầu không được trước ngày chuyển đến.");
        }
        boolean overlaps = jdbc.query("""
                SELECT starts_on, ends_on FROM resident_registrations
                WHERE resident_id = ? AND kind = ?
                FOR UPDATE
                """, (rs, row) -> {
                    LocalDate otherStart = rs.getObject("starts_on", LocalDate.class);
                    LocalDate otherEnd = rs.getObject("ends_on", LocalDate.class);
                    if (otherEnd != null && !otherEnd.isAfter(otherStart)) {
                        return false;
                    }
                    // Khoảng hiệu lực nửa mở [startsOn, endsOn): cho phép khai báo mới bắt đầu đúng ngày kết thúc cũ.
                    return (otherEnd == null || otherEnd.isAfter(startsOn))
                            && (endsOn == null || otherStart.isBefore(endsOn));
                }, residentId, kind).contains(true);
        if (overlaps) {
            throw new ApiException(HttpStatus.CONFLICT, "REGISTRATION_OVERLAP",
                    "Cư dân đã có đăng ký cùng loại trùng thời gian.", "startsOn");
        }

        LocalDateTime now = LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        var keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO resident_registrations
                        (resident_id, kind, starts_on, ends_on, address, reason, created_by, created_at_utc)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, residentId);
            statement.setString(2, kind);
            statement.setObject(3, startsOn);
            statement.setObject(4, endsOn);
            statement.setString(5, address);
            statement.setString(6, reason);
            statement.setLong(7, actorId);
            statement.setObject(8, now);
            return statement;
        }, keys);
        long id = keys.getKey().longValue();
        events.record(resident, kind, startsOn, reason, actorId);
        return find(id);
    }

    @Transactional
    public Registration end(long registrationId, JsonNode body, long actorId) {
        validateBody(body, Set.of("endedOn"));
        LocalDate endedOn = ResidentService.readDate(body.get("endedOn"), "endedOn", "Ngày kết thúc");
        Locked locked = lock(registrationId);
        LockedRegistration current = locked.registration();
        if (endedOn.isBefore(current.startsOn())) {
            throw ApiException.validation("endedOn", "Ngày kết thúc không được trước ngày bắt đầu.");
        }
        if (current.endsOn() != null && !endedOn.isBefore(current.endsOn())) {
            throw new ApiException(HttpStatus.CONFLICT, "REGISTRATION_ALREADY_ENDED",
                    "Đăng ký đã có ngày kết thúc sớm hơn hoặc bằng ngày này.", "endedOn");
        }
        close(locked.resident(), current, endedOn, endedOn, "Kết thúc " + kindLabel(current), actorId);
        return find(registrationId);
    }

    /** QĐ-V2-09: hủy khai báo chưa tới ngày bắt đầu, lưu ends_on = starts_on như QĐ-V2-08. */
    @Transactional
    public Registration cancel(long registrationId, long actorId) {
        Locked locked = lock(registrationId);
        LockedRegistration current = locked.registration();
        if (current.endsOn() != null && !current.endsOn().isAfter(current.startsOn())) {
            throw new ApiException(HttpStatus.CONFLICT, "REGISTRATION_ALREADY_ENDED",
                    "Khai báo này đã được hủy.", null);
        }
        LocalDate today = events.today();
        if (!current.startsOn().isAfter(today)) {
            throw new ApiException(HttpStatus.CONFLICT, "REGISTRATION_ALREADY_STARTED",
                    "Khai báo đã bắt đầu nên không hủy được. Hãy kết thúc khai báo.", null);
        }
        close(locked.resident(), current, current.startsOn(), today, cancelDetail(current), actorId);
        return find(registrationId);
    }

    private Locked lock(long registrationId) {
        Registration initial = jdbc.query(SELECT + " WHERE g.id = ?", ROW, registrationId).stream().findFirst()
                .orElseThrow(ResidentRegistrationService::registrationNotFound);
        apartments.findOneById(initial.apartmentId()).orElseThrow(ResidentRegistrationService::residentNotFound);
        Resident resident = residents.findLockedById(initial.residentId())
                .orElseThrow(ResidentRegistrationService::residentNotFound);
        // Re-read the registration with a locking current read after locking apartment -> resident.
        LockedRegistration current = jdbc.query("""
                SELECT id, resident_id, kind, starts_on, ends_on
                FROM resident_registrations
                WHERE id = ?
                FOR UPDATE
                """, (rs, row) -> new LockedRegistration(
                        rs.getLong("id"), rs.getLong("resident_id"), rs.getString("kind"),
                        rs.getObject("starts_on", LocalDate.class), rs.getObject("ends_on", LocalDate.class)),
                registrationId).stream().findFirst()
                .orElseThrow(ResidentRegistrationService::registrationNotFound);
        return new Locked(resident, current);
    }

    private void close(Resident resident, LockedRegistration registration, LocalDate endsOn, LocalDate occurredOn,
            String detail, long actorId) {
        jdbc.update("UPDATE resident_registrations SET ends_on = ? WHERE id = ?", endsOn, registration.id());
        events.record(resident, "REGISTRATION_ENDED", occurredOn, detail, actorId);
    }

    private static String kindLabel(LockedRegistration registration) {
        return "TEMP_RESIDENCE".equals(registration.kind()) ? "tạm trú" : "tạm vắng";
    }

    private static String cancelDetail(LockedRegistration registration) {
        return "Hủy " + kindLabel(registration) + " dự kiến từ " + VN_DATE.format(registration.startsOn());
    }

    /** Ngày bắt đầu sớm nhất trong các khai báo từng có hiệu lực hoặc còn mở, null nếu không có. */
    LocalDate earliestStart(long residentId) {
        return jdbc.queryForObject("""
                SELECT MIN(starts_on) FROM resident_registrations
                WHERE resident_id = ? AND (ends_on IS NULL OR ends_on > starts_on)
                """, LocalDate.class, residentId);
    }

    /** QĐ-V2-06: tự kết thúc mọi khai báo đang mở của cư dân khi chuyển đi, trong cùng giao dịch. */
    void endOpenForMoveOut(Resident resident, LocalDate movedOutOn, long actorId) {
        List<LockedRegistration> open = jdbc.query("""
                SELECT id, resident_id, kind, starts_on, ends_on
                FROM resident_registrations
                WHERE resident_id = ? AND (ends_on IS NULL OR ends_on > ?)
                ORDER BY id ASC
                FOR UPDATE
                """, (rs, row) -> new LockedRegistration(
                        rs.getLong("id"), rs.getLong("resident_id"), rs.getString("kind"),
                        rs.getObject("starts_on", LocalDate.class), rs.getObject("ends_on", LocalDate.class)),
                resident.getId(), movedOutOn);
        for (LockedRegistration registration : open) {
            boolean cancelledBeforeStart = movedOutOn.isBefore(registration.startsOn());
            LocalDate closedOn = cancelledBeforeStart
                    ? registration.startsOn()
                    : movedOutOn;
            if (registration.endsOn() != null && !registration.endsOn().isAfter(closedOn)) {
                continue;
            }
            close(resident, registration, closedOn, movedOutOn,
                    cancelledBeforeStart ? cancelDetail(registration) : "Kết thúc " + kindLabel(registration), actorId);
        }
    }

    private Registration find(long id) {
        return jdbc.query(SELECT + " WHERE g.id = ?", ROW, id).getFirst();
    }

    private void requireApartment(long apartmentId) {
        if (!apartments.existsById(apartmentId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ.", null);
        }
    }

    private static String optionalText(JsonNode value, String field, int max, String message) {
        if (value == null || value.isNull()) {
            return null;
        }
        if (!value.isString()) {
            throw ApiException.validation(field, message);
        }
        String text = ResidentService.stripUnicodeWhitespace(value.asString());
        if (text.length() > max) {
            throw ApiException.validation(field, message);
        }
        return text.isEmpty() ? null : text;
    }

    private static void validateBody(JsonNode body, Set<String> allowed) {
        if (body == null || !body.isObject()) {
            throw ApiException.badBody();
        }
        for (String field : body.propertyNames()) {
            if (!allowed.contains(field)) {
                throw ApiException.validation(field, "Trường dữ liệu không được hỗ trợ.");
            }
        }
    }

    private static ApiException residentNotFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "RESIDENT_NOT_FOUND", "Không tìm thấy cư dân.", null);
    }

    private static ApiException registrationNotFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "REGISTRATION_NOT_FOUND",
                "Không tìm thấy đăng ký tạm trú/tạm vắng.", "registrationId");
    }

    private record Locked(Resident resident, LockedRegistration registration) { }

    private record LockedRegistration(long id, long residentId, String kind, LocalDate startsOn, LocalDate endsOn) { }

    public record Registration(long id, long residentId, String residentName, long apartmentId, String kind,
                               LocalDate startsOn, LocalDate endsOn, String address, String reason,
                               Instant createdAt) { }
}
