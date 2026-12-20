package com.example.backend.apartment;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.ApiException;

import tools.jackson.databind.JsonNode;

/** HT3.14: phương tiện của căn hộ, dùng để tính phí gửi xe. */
@Service
public class VehicleService {

    private static final Set<String> TYPES = Set.of("MOTORBIKE", "CAR", "BICYCLE");
    private static final String SELECT = """
            SELECT id, apartment_id, vehicle_type, plate_number, description, status, registered_on, removed_on
            FROM vehicles
            """;
    private static final RowMapper<Vehicle> ROW = (rs, row) -> new Vehicle(
            rs.getLong("id"), rs.getLong("apartment_id"), rs.getString("vehicle_type"),
            rs.getString("plate_number"), rs.getString("description"), rs.getString("status"),
            rs.getObject("registered_on", LocalDate.class), rs.getObject("removed_on", LocalDate.class));

    private final JdbcTemplate jdbc;
    private final ApartmentRepository apartments;
    private final ResidentEventLog clock;

    public VehicleService(JdbcTemplate jdbc, ApartmentRepository apartments, ResidentEventLog clock) {
        this.jdbc = jdbc;
        this.apartments = apartments;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Vehicle> forApartment(long apartmentId) {
        if (!apartments.existsById(apartmentId)) {
            throw apartmentNotFound();
        }
        return jdbc.query(SELECT + " WHERE apartment_id = ? ORDER BY status, vehicle_type, id", ROW, apartmentId);
    }

    @Transactional
    public Vehicle register(long apartmentId, JsonNode body, long actorId) {
        validateBody(body, Set.of("vehicleType", "plateNumber", "description", "registeredOn"));
        JsonNode typeNode = body.get("vehicleType");
        if (typeNode == null || !typeNode.isString() || !TYPES.contains(typeNode.asString())) {
            throw ApiException.validation("vehicleType", "Loại xe phải là MOTORBIKE, CAR hoặc BICYCLE.");
        }
        String type = typeNode.asString();
        Plate plate = readPlate(body.get("plateNumber"), type);
        String description = readText(body.get("description"), "description", 120, "Mô tả tối đa 120 ký tự.");
        LocalDate registeredOn = body.has("registeredOn") && !body.get("registeredOn").isNull()
                ? ResidentService.readDate(body.get("registeredOn"), "registeredOn", "Ngày đăng ký")
                : clock.today();
        if (registeredOn.isAfter(clock.today())) {
            throw ApiException.validation("registeredOn", "Ngày đăng ký không được sau hôm nay.");
        }

        apartments.findOneById(apartmentId).orElseThrow(VehicleService::apartmentNotFound);
        if (plate != null && !jdbc.queryForList(
                "SELECT id FROM vehicles WHERE active_plate_key = ?", Long.class, plate.key()).isEmpty()) {
            throw plateExists();
        }
        var keys = new GeneratedKeyHolder();
        try {
            jdbc.update(connection -> {
                var statement = connection.prepareStatement("""
                        INSERT INTO vehicles (apartment_id, vehicle_type, plate_number, description, status,
                            registered_on, created_by)
                        VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?)
                        """, new String[] {"id"});
                statement.setLong(1, apartmentId);
                statement.setString(2, type);
                statement.setString(3, plate == null ? null : plate.display());
                statement.setString(4, description);
                statement.setObject(5, registeredOn);
                statement.setLong(6, actorId);
                return statement;
            }, keys);
        } catch (DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof SQLException sql && sql.getMessage() != null
                    && sql.getMessage().toLowerCase(Locale.ROOT).contains("uq_vehicles_active_plate")) {
                throw plateExists();
            }
            throw ex;
        }
        return find(keys.getKey().longValue());
    }

    @Transactional
    public Vehicle remove(long vehicleId, JsonNode body) {
        validateBody(body, Set.of("removedOn"));
        LocalDate removedOn = ResidentService.readDate(body.get("removedOn"), "removedOn", "Ngày thôi gửi xe");
        Vehicle vehicle = jdbc.query(SELECT + " WHERE id = ? FOR UPDATE", ROW, vehicleId).stream().findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND",
                        "Không tìm thấy phương tiện.", "vehicleId"));
        if (!"ACTIVE".equals(vehicle.status())) {
            throw new ApiException(HttpStatus.CONFLICT, "VEHICLE_ALREADY_REMOVED", "Phương tiện đã thôi gửi.", null);
        }
        if (removedOn.isAfter(clock.today())) {
            throw ApiException.validation("removedOn", "Ngày thôi gửi không được sau hôm nay.");
        }
        if (removedOn.isBefore(vehicle.registeredOn())) {
            throw ApiException.validation("removedOn", "Ngày thôi gửi không được trước ngày đăng ký.");
        }
        jdbc.update("UPDATE vehicles SET status = 'REMOVED', removed_on = ? WHERE id = ?", removedOn, vehicleId);
        return find(vehicleId);
    }

    private Vehicle find(long id) {
        return jdbc.query(SELECT + " WHERE id = ?", ROW, id).getFirst();
    }

    private static Plate readPlate(JsonNode value, String type) {
        if (value == null || value.isNull() || (value.isString() && value.asString().isBlank())) {
            if ("BICYCLE".equals(type)) {
                return null;
            }
            throw ApiException.validation("plateNumber", "Vui lòng nhập biển số.");
        }
        if (!value.isString()) {
            throw ApiException.validation("plateNumber", "Biển số không hợp lệ.");
        }
        String plate = value.asString().strip().toUpperCase(Locale.ROOT)
                .replaceAll("[\\p{javaWhitespace}\\p{Zs}]+", "-");
        if (!plate.matches("[0-9]{2}[A-Z][A-Z0-9]?-?(?=[0-9.]{4,6}$)(?=[0-9.]*[0-9])[0-9.]{4,6}")) {
            throw ApiException.validation("plateNumber", "Biển số chưa đúng dạng, ví dụ 29X1-12345 hoặc 30K-123.45.");
        }
        return new Plate(plate, plate.replace("-", "").replace(".", ""));
    }

    private static String readText(JsonNode value, String field, int max, String message) {
        if (value == null || value.isNull()) {
            return null;
        }
        if (!value.isString() || value.asString().strip().length() > max) {
            throw ApiException.validation(field, message);
        }
        String text = value.asString().strip();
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

    private static ApiException plateExists() {
        return new ApiException(HttpStatus.CONFLICT, "PLATE_EXISTS", "Biển số đang được đăng ký cho xe khác.",
                "plateNumber");
    }

    private static ApiException apartmentNotFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ.", null);
    }

    private record Plate(String display, String key) { }

    public record Vehicle(long id, long apartmentId, String vehicleType, String plateNumber, String description,
                          String status, LocalDate registeredOn, LocalDate removedOn) { }
}
