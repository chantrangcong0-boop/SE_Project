package com.example.backend.apartment;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.example.backend.common.ApiException;
import com.example.backend.common.RowVersion;

@Service
public class ApartmentService {
    private static final BigDecimal MAX_AREA = new BigDecimal("999999.99");
    private final ApartmentRepository apartments;
    private final ResidentRepository residents;

    public ApartmentService(ApartmentRepository apartments, ResidentRepository residents) {
        this.apartments = apartments;
        this.residents = residents;
    }

    public List<ApartmentDto> list(String code) {
        if (code == null) {
            return apartments.findAllByOrderByCodeAscIdAsc().stream().map(ApartmentDto::from).toList();
        }
        String normalized = normalizeCode(code);
        return apartments.findByCodeIgnoreCase(normalized).stream()
                .filter(apartment -> normalizeCode(apartment.getCode()).equals(normalized))
                .map(ApartmentDto::from).toList();
    }

        private String normalizeCode(String code) {
        String normalized = stripCodeWhitespace(code == null ? "" : code).toUpperCase(Locale.ROOT);
        if (normalized.isEmpty()) {
            throw ApiException.validation("code", "Vui lòng nhập mã căn hộ.");
        }
        if (normalized.length() > 32) {
            throw ApiException.validation("code", "Mã căn hộ tối đa 32 ký tự sau khi bỏ khoảng trắng đầu/cuối.");
        }
        return normalized;
    }

    private String stripCodeWhitespace(String value) {
        int start = 0;
        int end = value.length();
        while (start < end) {
            int codePoint = value.codePointAt(start);
            if (!isCodeWhitespace(codePoint)) {
                break;
            }
            start += Character.charCount(codePoint);
        }
        while (start < end) {
            int codePoint = value.codePointBefore(end);
            if (!isCodeWhitespace(codePoint)) {
                break;
            }
            end -= Character.charCount(codePoint);
        }
        return value.substring(start, end);
    }

    private boolean isCodeWhitespace(int codePoint) {
        return Character.isWhitespace(codePoint) || Character.isSpaceChar(codePoint) || codePoint == 0xfeff;
    }

    public ApartmentDto get(long apartmentId) {
        return ApartmentDto.from(requireApartment(apartmentId));
    }

    public List<ResidentDto> residents(long apartmentId) {
        requireApartment(apartmentId);
        return residents.findAllByApartmentIdOrderByIdAsc(apartmentId).stream().map(ResidentDto::from).toList();
    }

    @Transactional
    public ApartmentDto create(String code, BigDecimal areaM2) {
        String normalized = normalizeCode(code);
        BigDecimal area = validateArea(areaM2);
        if (apartments.findByCodeIgnoreCase(normalized).isPresent()) {
            throw duplicateCode();
        }
        try {
            return ApartmentDto.from(apartments.saveAndFlush(new Apartment(normalized, area)));
        } catch (DataIntegrityViolationException ex) {
            // The unique key also catches simultaneous attempts to create the same code.
            if (ex.getMostSpecificCause() instanceof SQLException sql
                    && (sql.getErrorCode() == 1062 || "23505".equals(sql.getSQLState()))) {
                throw duplicateCode();
            }
            throw ex;
        }
    }

    @Transactional
    public ApartmentDto update(long apartmentId, BigDecimal areaM2, int version) {
        BigDecimal area = validateArea(areaM2);
        // The row stays locked until commit, so comparing here equals UPDATE ... WHERE version = ?.
        Apartment apartment = apartments.findOneById(apartmentId).orElseThrow(this::notFound);
        RowVersion.check(apartment.getVersion(), version);
        if (apartment.getAreaM2().compareTo(area) != 0) {
            apartment.changeArea(area);
        }
        return ApartmentDto.from(apartment);
    }

    @Transactional
    public void delete(long apartmentId) {
        Apartment apartment = apartments.findOneById(apartmentId).orElseThrow(this::notFound);
        if (residents.existsByApartmentId(apartmentId)) {
            throw apartmentHasResidents();
        }
        try {
            apartments.delete(apartment);
            apartments.flush();
        } catch (DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof SQLException sql
                    && (sql.getErrorCode() == 1451 || "23503".equals(sql.getSQLState()))) {
                throw linkedDataConflict(sql.getMessage().toLowerCase(java.util.Locale.ROOT));
            }
            throw ex;
        }
    }

    /** Map the foreign key that blocked the delete to the link the user has to resolve. */
    private ApiException linkedDataConflict(String message) {
        if (message.contains("fk_billing_targets_apartment")) {
            return conflict("APARTMENT_HAS_BILLING_TARGETS", "Không thể xóa căn hộ đang được dùng để tính phí.");
        }
        if (message.contains("fk_vehicles_apartment")) {
            return conflict("APARTMENT_HAS_VEHICLES", "Không thể xóa căn hộ đã đăng ký phương tiện.");
        }
        if (message.contains("fk_donations_apartment")) {
            return conflict("APARTMENT_HAS_DONATIONS", "Không thể xóa căn hộ đã có khoản đóng góp.");
        }
        if (message.contains("fk_resident_events_apartment")) {
            return conflict("APARTMENT_HAS_RESIDENT_HISTORY", "Không thể xóa căn hộ đã có lịch sử biến động nhân khẩu.");
        }
        if (message.contains("fk_residents_apartment")) {
            return apartmentHasResidents();
        }
        return conflict("APARTMENT_IN_USE", "Không thể xóa căn hộ đang được dữ liệu khác tham chiếu.");
    }

    private ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message, null);
    }

    private BigDecimal validateArea(BigDecimal value) {
        if (value == null) {
            throw ApiException.validation("areaM2", "Vui lòng nhập diện tích.");
        }
        if (value.signum() <= 0 || value.compareTo(MAX_AREA) > 0 || value.stripTrailingZeros().scale() > 2) {
            throw ApiException.validation("areaM2", "Diện tích phải lớn hơn 0, tối đa 999999,99 m² và có tối đa 2 chữ số thập phân.");
        }
        return value.setScale(2);
    }

    private Apartment requireApartment(long apartmentId) {
        return apartments.findById(apartmentId).orElseThrow(this::notFound);
    }

    private ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ.", null);
    }

    private ApiException duplicateCode() {
        return new ApiException(HttpStatus.CONFLICT, "DUPLICATE_APARTMENT_CODE", "Mã căn hộ đã tồn tại.", "code");
    }

    private ApiException apartmentHasResidents() {
        return new ApiException(HttpStatus.CONFLICT, "APARTMENT_HAS_RESIDENTS",
                "Chỉ có thể xóa căn hộ chưa có cư dân.", null);
    }
}
