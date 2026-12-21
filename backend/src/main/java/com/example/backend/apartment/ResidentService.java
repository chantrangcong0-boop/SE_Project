package com.example.backend.apartment;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.sql.SQLException;
import java.util.Objects;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.ApiException;
import com.example.backend.common.RowVersion;

import tools.jackson.databind.JsonNode;

@Service
public class ResidentService {

    private static final Set<String> PROFILE_FIELDS = Set.of(
            "gender", "dateOfBirth", "idNumber", "relationship");
    private static final DateTimeFormatter VN_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Set<String> GENDERS = Set.of(
            "MALE", "FEMALE", "OTHER");

    private final ApartmentRepository apartments;
    private final ResidentRepository residents;
    private final ResidentEventLog events;
    private final ResidentRegistrationService registrations;

    public ResidentService(
            ApartmentRepository apartments,
            ResidentRepository residents,
            ResidentEventLog events,
            ResidentRegistrationService registrations) {
        this.apartments = apartments;
        this.residents = residents;
        this.events = events;
        this.registrations = registrations;
    }

    @Transactional
    public ResidentDto create(long apartmentId, JsonNode body,
                              long actorId) {
        validateBody(body, Set.of("fullName", "phone", "isHead",
                "gender", "dateOfBirth", "idNumber", "relationship",
                "movedInOn"));

        lockApartment(apartmentId);

        String fullName = readName(body.get("fullName"));
        String phone = readPhone(body.get("phone"), null);

        boolean head = body.has("isHead")
                && readBoolean(body.get("isHead"));

        if (head && residents.countActiveHeads(apartmentId) > 0) {
            throw headConflict();
        }

        Profile profile = readProfile(body, null);
        LocalDate today = events.today();
        LocalDate movedInOn = body.has("movedInOn")
                && !body.get("movedInOn").isNull()
                ? readDate(body.get("movedInOn"), "movedInOn",
                        "Ngày chuyển đến")
                : today;
        checkMovedInOn(movedInOn, today, profile.dateOfBirth());
        requireUniqueIdNumber(profile.idNumber(), null);

        Resident resident = new Resident(
                apartmentId, fullName, phone, head);
        resident.setProfile(profile.gender(), profile.dateOfBirth(),
                profile.idNumber(), profile.relationship());
        resident.setMovedInOn(movedInOn);

        ResidentDto saved = save(resident);
        events.record(resident, "MOVED_IN", movedInOn, null, actorId);
        if (head) {
            events.record(resident, "HEAD_ASSIGNED", movedInOn,
                    null, actorId);
        }
        return saved;
    }

    @Transactional
    public ResidentDto update(long residentId, JsonNode body,
                              long actorId) {
        validateBody(body, Set.of("fullName", "phone", "isHead",
                "gender", "dateOfBirth", "idNumber", "relationship",
                "movedInOn", "version"));

        int expectedVersion = RowVersion.required(body.get("version"));
        if (body.size() <= 1) {
            throw ApiException.validation(
                    null, "Không có thông tin cần cập nhật.");
        }

        // Chỉ đọc apartmentId dạng scalar trước khi khóa để tránh lưu bản cũ của Resident trong L1 cache.
        long apartmentId = requireApartmentId(residentId);
        lockApartment(apartmentId);

        Resident resident = residents.findLockedById(residentId)
                .orElseThrow(this::residentNotFound);

        RowVersion.check(resident.getVersion(), expectedVersion);

        if (!resident.isActive()) {
            throw movedOutConflict();
        }

        String fullName = body.has("fullName")
                ? readName(body.get("fullName"))
                : resident.getFullName();

        String phone = body.has("phone")
                ? readPhone(body.get("phone"), resident.getPhone())
                : resident.getPhone();

        boolean head = body.has("isHead")
                ? readBoolean(body.get("isHead"))
                : resident.isHead();

        if (head && !resident.isHead()
                && residents.countActiveHeads(
                        resident.getApartmentId()) > 0) {
            throw headConflict();
        }

        Profile profile = readProfile(body, resident);
        LocalDate movedInOn = resident.getMovedInOn();
        if (body.has("movedInOn")) {
            movedInOn = readDate(body.get("movedInOn"), "movedInOn",
                    "Ngày chuyển đến");
        }
        boolean movedInChanged = !Objects.equals(movedInOn,
                resident.getMovedInOn());
        if (movedInChanged) {
            checkMovedInOn(movedInOn, events.today(), profile.dateOfBirth());
            LocalDate firstRegistration = registrations.earliestStart(
                    resident.getId());
            if (firstRegistration != null
                    && movedInOn.isAfter(firstRegistration)) {
                throw ApiException.validation("movedInOn",
                        "Ngày chuyển đến không được sau ngày bắt đầu khai báo tạm trú/tạm vắng đã có.");
            }
        }
        if (profile.dateOfBirth() != null && movedInOn != null
                && movedInOn.isBefore(profile.dateOfBirth())) {
            throw ApiException.validation("dateOfBirth",
                    "Ngày sinh không được sau ngày chuyển đến.");
        }
        requireUniqueIdNumber(profile.idNumber(), resident.getId());

        boolean profileChanged = movedInChanged
                || !Objects.equals(fullName, resident.getFullName())
                || !Objects.equals(phone, resident.getPhone())
                || !profile.equals(new Profile(resident.getGender(),
                        resident.getDateOfBirth(), resident.getIdNumber(),
                        resident.getRelationship()));
        boolean headChanged = head != resident.isHead();
        String detail = movedInChanged
                ? movedInDetail(resident.getMovedInOn(), movedInOn) : null;

        if (profileChanged || headChanged) {
            resident.setFullName(fullName);
            resident.setPhone(phone);
            resident.setHead(head);
            resident.setProfile(profile.gender(), profile.dateOfBirth(),
                    profile.idNumber(), profile.relationship());
            resident.setMovedInOn(movedInOn);
            resident.bumpVersion();
        }

        ResidentDto saved = save(resident);
        if (profileChanged) {
            events.record(resident, "PROFILE_UPDATED", events.today(),
                    detail, actorId);
        }
        if (headChanged) {
            events.record(resident,
                    head ? "HEAD_ASSIGNED" : "HEAD_REMOVED",
                    events.today(), null, actorId);
        }
        return saved;
    }

    @Transactional
    public ResidentDto moveOut(long residentId, JsonNode body,
                               long actorId) {
        validateBody(body, Set.of("movedOutOn", "version"));

        int expectedVersion = RowVersion.required(body.get("version"));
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

        long apartmentId = requireApartmentId(residentId);
        lockApartment(apartmentId);

        Resident resident = residents.findLockedById(residentId)
                .orElseThrow(this::residentNotFound);

        RowVersion.check(resident.getVersion(), expectedVersion);

        if (!resident.isActive()) {
            throw movedOutConflict();
        }
        if (resident.getMovedInOn() != null
                && movedOutOn.isBefore(resident.getMovedInOn())) {
            throw ApiException.validation("movedOutOn",
                    "Ngày chuyển đi không được trước ngày chuyển đến.");
        }
        LocalDate latestHeadAssigned = events.latestOccurredOn(
                resident.getId(), "HEAD_ASSIGNED");
        if (latestHeadAssigned != null
                && movedOutOn.isBefore(latestHeadAssigned)) {
            throw ApiException.validation("movedOutOn",
                    "Ngày chuyển đi không được trước ngày đặt làm chủ hộ.");
        }
        if (movedOutOn.isAfter(events.today())) {
            throw ApiException.validation("movedOutOn",
                    "Ngày chuyển đi không được sau hôm nay.");
        }

        resident.moveOut(movedOutOn);

        ResidentDto saved = save(resident);
        registrations.endOpenForMoveOut(resident, movedOutOn, actorId);
        events.record(resident, "MOVED_OUT", movedOutOn, null, actorId);
        return saved;
    }

    private static void checkMovedInOn(LocalDate movedInOn, LocalDate today,
                                       LocalDate dateOfBirth) {
        if (movedInOn.isAfter(today)) {
            throw ApiException.validation("movedInOn",
                    "Ngày chuyển đến không được sau hôm nay.");
        }
        if (dateOfBirth != null && movedInOn.isBefore(dateOfBirth)) {
            throw ApiException.validation("movedInOn",
                    "Ngày chuyển đến không được trước ngày sinh.");
        }
    }

    /** Lịch sử chỉ thêm, không sửa: giữ cả ngày cũ và ngày mới trong nội dung sự kiện. */
    private static String movedInDetail(LocalDate before, LocalDate after) {
        return "Sửa ngày chuyển đến từ "
                + (before == null ? "chưa khai" : VN_DATE.format(before))
                + " thành " + VN_DATE.format(after);
    }

    private void lockApartment(long apartmentId) {
        apartments.findOneById(apartmentId).orElseThrow(
                () -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "APARTMENT_NOT_FOUND",
                        "Không tìm thấy căn hộ.",
                        null));
    }

    private long requireApartmentId(long residentId) {
        return residents.findApartmentIdById(residentId)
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
                if (sql.getMessage() != null
                        && sql.getMessage().toLowerCase(
                                java.util.Locale.ROOT)
                            .contains("uq_residents_active_id_number")) {
                    throw new ApiException(HttpStatus.CONFLICT,
                            "ID_NUMBER_EXISTS",
                            "Số CCCD đã thuộc một cư dân đang ở.",
                            "idNumber");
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

        String name = stripUnicodeWhitespace(value.asString());

        if (name.isEmpty() || name.length() > 120) {
            throw ApiException.validation(
                    "fullName",
                    "Họ tên phải có từ 1 đến 120 ký tự.");
        }

        return name;
    }

    private String readPhone(JsonNode value, String current) {
        if (value == null || value.isNull()) {
            return null;
        }

        if (!value.isString()) {
            throw ApiException.validation(
                    "phone", "Số điện thoại không hợp lệ.");
        }

        String phone = stripUnicodeWhitespace(value.asString());

        if (phone.length() > 20) {
            throw ApiException.validation(
                    "phone",
                    "Số điện thoại tối đa 20 ký tự.");
        }

        if (phone.isEmpty()) {
            return null;
        }
        // Giữ được số cũ chưa đúng dạng khi chỉ sửa trường khác.
        long digits = phone.chars().filter(c -> c >= '0' && c <= '9').count();
        if (!phone.equals(current)
                && (!phone.matches("[+(]?[0-9][0-9 .()-]*")
                    || digits < 8 || digits > 15)) {
            throw ApiException.validation("phone",
                    "Số điện thoại gồm 8 đến 15 chữ số.");
        }
        return phone;
    }

    private Profile readProfile(JsonNode body, Resident current) {
        String gender = current == null ? null : current.getGender();
        LocalDate dateOfBirth = current == null
                ? null : current.getDateOfBirth();
        String idNumber = current == null ? null : current.getIdNumber();
        String relationship = current == null
                ? null : current.getRelationship();

        if (body.has("gender")) {
            JsonNode value = body.get("gender");
            if (value.isNull()) {
                gender = null;
            } else if (!value.isString()
                    || !GENDERS.contains(value.asString())) {
                throw ApiException.validation("gender",
                        "Giới tính phải là MALE, FEMALE hoặc OTHER.");
            } else {
                gender = value.asString();
            }
        }
        if (body.has("dateOfBirth")) {
            JsonNode value = body.get("dateOfBirth");
            dateOfBirth = value.isNull() ? null
                    : readDate(value, "dateOfBirth", "Ngày sinh");
            if (dateOfBirth != null && (dateOfBirth.isAfter(events.today())
                    || dateOfBirth.getYear() < 1900)) {
                throw ApiException.validation("dateOfBirth",
                        "Ngày sinh phải từ năm 1900 đến hôm nay.");
            }
        }
        if (body.has("idNumber")) {
            JsonNode value = body.get("idNumber");
            if (value.isNull()) {
                idNumber = null;
            } else if (!value.isString()
                    || !value.asString().strip().matches("[0-9]{12}")) {
                throw ApiException.validation("idNumber",
                        "Số CCCD gồm đúng 12 chữ số.");
            } else {
                idNumber = value.asString().strip();
            }
        }
        if (body.has("relationship")) {
            JsonNode value = body.get("relationship");
            if (value.isNull()) {
                relationship = null;
            } else if (!value.isString()) {
                throw ApiException.validation("relationship",
                        "Quan hệ với chủ hộ tối đa 40 ký tự.");
            } else {
                String text = stripUnicodeWhitespace(value.asString());
                if (text.length() > 40) {
                    throw ApiException.validation("relationship",
                            "Quan hệ với chủ hộ tối đa 40 ký tự.");
                }
                relationship = text.isEmpty() ? null : text;
            }
        }
        return new Profile(gender, dateOfBirth, idNumber, relationship);
    }

    static String stripUnicodeWhitespace(String value) {
        int start = 0;
        int end = value.length();
        while (start < end) {
            int cp = value.codePointAt(start);
            if (!isUnicodeWhitespace(cp)) {
                break;
            }
            start += Character.charCount(cp);
        }
        while (start < end) {
            int cp = value.codePointBefore(end);
            if (!isUnicodeWhitespace(cp)) {
                break;
            }
            end -= Character.charCount(cp);
        }
        return value.substring(start, end);
    }

    private static boolean isUnicodeWhitespace(int codePoint) {
        return Character.isWhitespace(codePoint)
                || Character.isSpaceChar(codePoint)
                || codePoint == 0xFEFF;
    }

    static LocalDate readDate(JsonNode value, String field, String label) {
        String message = label + " phải có định dạng YYYY-MM-DD.";
        if (value == null || !value.isString()) {
            throw ApiException.validation(field, message);
        }
        try {
            LocalDate date = LocalDate.parse(value.asString());
            if (!date.toString().equals(value.asString())
                    || date.getYear() < 1000 || date.getYear() > 9999) {
                throw ApiException.validation(field, message);
            }
            return date;
        } catch (java.time.format.DateTimeParseException ex) {
            throw ApiException.validation(field, message);
        }
    }

    private void requireUniqueIdNumber(String idNumber, Long residentId) {
        if (idNumber != null
                && residents.countActiveByIdNumber(idNumber,
                        residentId == null ? -1L : residentId) > 0) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "ID_NUMBER_EXISTS",
                    "Số CCCD đã thuộc một cư dân đang ở.", "idNumber");
        }
    }

    private record Profile(String gender, LocalDate dateOfBirth,
                           String idNumber, String relationship) { }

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