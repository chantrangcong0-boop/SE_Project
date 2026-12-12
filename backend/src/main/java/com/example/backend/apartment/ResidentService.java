package com.example.backend.apartment;

import java.time.LocalDate;
import java.sql.SQLException;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.ApiException;

import tools.jackson.databind.JsonNode;

@Service
public class ResidentService {

    private final ApartmentRepository apartments;
    private final ResidentRepository residents;

    public ResidentService(
            ApartmentRepository apartments,
            ResidentRepository residents) {
        this.apartments = apartments;
        this.residents = residents;
    }

    @Transactional
    public ResidentDto create(long apartmentId, JsonNode body) {
        validateBody(body, Set.of("fullName", "phone", "isHead"));

        lockApartment(apartmentId);

        String fullName = readName(body.get("fullName"));
        String phone = readPhone(body.get("phone"));

        boolean head = body.has("isHead")
                && readBoolean(body.get("isHead"));

        if (head && residents.countActiveHeads(apartmentId) > 0) {
            throw headConflict();
        }

        Resident resident = new Resident(
                apartmentId, fullName, phone, head);

        return save(resident);
    }

    @Transactional
    public ResidentDto update(long residentId, JsonNode body) {
        validateBody(body, Set.of("fullName", "phone", "isHead"));

        if (body.isEmpty()) {
            throw ApiException.validation(
                    null, "Không có thông tin cần cập nhật.");
        }

        Resident resident = requireResident(residentId);
        lockApartment(resident.getApartmentId());

        // Reload after acquiring the apartment lock.
        resident = residents.findLockedById(residentId)
                .orElseThrow(this::residentNotFound);

        if (!resident.isActive()) {
            throw movedOutConflict();
        }

        String fullName = body.has("fullName")
                ? readName(body.get("fullName"))
                : resident.getFullName();

        String phone = body.has("phone")
                ? readPhone(body.get("phone"))
                : resident.getPhone();

        boolean head = body.has("isHead")
                ? readBoolean(body.get("isHead"))
                : resident.isHead();

        if (head && !resident.isHead()
                && residents.countActiveHeads(
                        resident.getApartmentId()) > 0) {
            throw headConflict();
        }

        resident.setFullName(fullName);
        resident.setPhone(phone);
        resident.setHead(head);

        return save(resident);
    }

    @Transactional
    public ResidentDto moveOut(long residentId, JsonNode body) {
        validateBody(body, Set.of("movedOutOn"));

        JsonNode value = body.get("movedOutOn");

        if (value == null || !value.isString()) {
            throw invalidMoveOutDate();
        }

        LocalDate movedOutOn;

        try {
            movedOutOn = LocalDate.parse(value.asString());

            if (!movedOutOn.toString().equals(value.asString())
                    || movedOutOn.getYear() < 1000
                    || movedOutOn.getYear() > 9999) {
                throw invalidMoveOutDate();
            }
        } catch (java.time.format.DateTimeParseException ex) {
            throw invalidMoveOutDate();
        }

        Resident resident = requireResident(residentId);
        lockApartment(resident.getApartmentId());

        resident = residents.findLockedById(residentId)
                .orElseThrow(this::residentNotFound);

        if (!resident.isActive()) {
            throw movedOutConflict();
        }

        resident.moveOut(movedOutOn);

        return save(resident);
    }

    private void lockApartment(long apartmentId) {
        apartments.findOneById(apartmentId).orElseThrow(
                () -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "APARTMENT_NOT_FOUND",
                        "Không tìm thấy căn hộ.",
                        null));
    }

    private Resident requireResident(long residentId) {
        return residents.findById(residentId)
                .orElseThrow(this::residentNotFound);
    }

    private ResidentDto save(Resident resident) {
        try {
            return ResidentDto.from(
                    residents.saveAndFlush(resident));
        } catch (DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof SQLException sql
                    && (sql.getErrorCode() == 1062
                        || "23505".equals(sql.getSQLState()))) {
                if (sql.getMessage() != null
                        && sql.getMessage().toLowerCase(
                                java.util.Locale.ROOT)
                            .contains("uq_residents_active_head")) {
                    throw headConflict();
                }
            }
            throw ex;
        }
    }

    private void validateBody(
            JsonNode body, Set<String> allowedFields) {

        if (body == null || !body.isObject()) {
            throw ApiException.badBody();
        }

        for (String field : body.propertyNames()) {
            if (!allowedFields.contains(field)) {
                throw ApiException.validation(
                        field, "Trường dữ liệu không được hỗ trợ.");
            }
        }
    }

    private String readName(JsonNode value) {
        if (value == null || !value.isString()) {
            throw ApiException.validation(
                    "fullName", "Vui lòng nhập họ tên.");
        }

        String name = value.asString().strip();

        if (name.isEmpty() || name.length() > 120) {
            throw ApiException.validation(
                    "fullName",
                    "Họ tên phải có từ 1 đến 120 ký tự.");
        }

        return name;
    }

    private String readPhone(JsonNode value) {
        if (value == null || value.isNull()) {
            return null;
        }

        if (!value.isString()) {
            throw ApiException.validation(
                    "phone", "Số điện thoại không hợp lệ.");
        }

        String phone = value.asString().strip();

        if (phone.length() > 20) {
            throw ApiException.validation(
                    "phone",
                    "Số điện thoại tối đa 20 ký tự.");
        }

        return phone.isEmpty() ? null : phone;
    }

    private boolean readBoolean(JsonNode value) {
        if (value == null || !value.isBoolean()) {
            throw ApiException.validation(
                    "isHead", "Giá trị chủ hộ phải là boolean.");
        }

        return value.asBoolean();
    }

    private ApiException residentNotFound() {
        return new ApiException(
                HttpStatus.NOT_FOUND,
                "RESIDENT_NOT_FOUND",
                "Không tìm thấy cư dân.",
                null);
    }

    private ApiException headConflict() {
        return new ApiException(
                HttpStatus.CONFLICT,
                "ACTIVE_HEAD_EXISTS",
                "Căn hộ đã có chủ hộ đang ở.",
                "isHead");
    }

    private ApiException movedOutConflict() {
        return new ApiException(
                HttpStatus.CONFLICT,
                "RESIDENT_ALREADY_MOVED_OUT",
                "Cư dân đã chuyển đi.",
                null);
    }

    private ApiException invalidMoveOutDate() {
        return ApiException.validation(
                "movedOutOn",
                "Ngày chuyển đi phải có định dạng YYYY-MM-DD.");
    }
}