package com.example.backend.billing;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.example.backend.common.ApiException;
import com.example.backend.common.RowVersion;
import tools.jackson.databind.JsonNode;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class BillingConfigService {
    private static final String SELECT_FEES = "SELECT id, code, name, calculation_method, active, version FROM fee_types";
    private static final String SELECT_PERIODS = "SELECT id, period_code, starts_on, ends_before, status, version FROM billing_periods";
    private static final RowMapper<Fee> FEE = (rs, row) -> new Fee(rs.getLong("id"), rs.getString("code"),
            rs.getString("name"), rs.getString("calculation_method"), rs.getBoolean("active"), rs.getInt("version"));
    private static final RowMapper<Period> PERIOD = (rs, row) -> new Period(rs.getLong("id"),
            rs.getString("period_code"), rs.getObject("starts_on", LocalDate.class),
            rs.getObject("ends_before", LocalDate.class), rs.getString("status"), rs.getInt("version"), List.of());
    private static final String SELECT_RATES = """
            SELECT id, fee_type_id, unit_price_vnd, effective_from, effective_to FROM fee_rates WHERE fee_type_id = ?
            """;
    private static final RowMapper<Rate> RATE = (rs, row) -> new Rate(rs.getLong("id"), rs.getLong("fee_type_id"),
            rs.getBigDecimal("unit_price_vnd"), rs.getObject("effective_from", LocalDate.class),
            rs.getObject("effective_to", LocalDate.class));

    private final JdbcTemplate jdbc;

    private final Clock clock;

    BillingConfigService(JdbcTemplate jdbc, Clock clock) {
        this.clock = clock;
        this.jdbc = jdbc;
    }

    public List<Fee> fees() {
        return jdbc.query(SELECT_FEES + " ORDER BY code, id", FEE);
    }

    @Transactional
    public Fee saveFee(Long id, FeeInput input) {
        String code = requiredText("code", input.code(), 32).toUpperCase(Locale.ROOT);
        if (!code.matches("[A-Z0-9][A-Z0-9_-]{0,31}")) {
            throw ApiException.validation("code", "Mã phí dùng chữ A–Z, số, dấu gạch ngang hoặc gạch dưới.");
        }
        String name = requiredText("name", input.name(), 120);
        String method = input.calculationMethod();
        if (method == null || !Set.of("fixed", "per_m2", "per_unit", "per_motor", "per_car").contains(method)) {
            throw ApiException.validation("calculationMethod",
                    "Chọn cách tính: cố định, theo diện tích, theo chỉ số, theo số xe máy hoặc theo số ô tô.");
        }
        if (input.active() == null) {
            throw ApiException.validation("active", "Chọn trạng thái loại phí.");
        }
        int version = 0;
        try {
            if (id == null) {
                id = insert("INSERT INTO fee_types(code,name,calculation_method,active) VALUES (?,?,?,?)",
                        code, name, method, input.active());
            } else {
                int expected = RowVersion.required(input.version());
                Fee old = fee(id, true);
                RowVersion.check(old.version(), expected);
                version = expected;
                if (!old.code().equals(code)) {
                    throw ApiException.validation("code", "Mã loại phí đã tạo được giữ cố định.");
                }
                if (!old.calculationMethod().equals(method)
                        && !jdbc.queryForList("SELECT id FROM fee_rates WHERE fee_type_id=? LIMIT 1", Long.class, id).isEmpty()) {
                    throw conflict("FEE_METHOD_LOCKED", "Loại phí đã có đơn giá. Hãy giữ nguyên cách tính.", "calculationMethod");
                }
                if (!old.name().equals(name) || !old.calculationMethod().equals(method) || old.active() != input.active()) {
                    if (jdbc.update("""
                            UPDATE fee_types SET name=?,calculation_method=?,active=?,version=version+1
                            WHERE id=? AND version=?
                            """, name, method, input.active(), id, expected) == 0) {
                        throw RowVersion.stale();
                    }
                    version = expected + 1;
                }
            }
        } catch (DuplicateKeyException ex) {
            throw conflict("FEE_CODE_EXISTS", "Mã loại phí đã tồn tại.", "code");
        }
        return new Fee(id, code, name, method, input.active(), version);
    }

    @Transactional(readOnly = true)
    public List<Rate> rates(long feeId) {
        fee(feeId, false);
        return jdbc.query(SELECT_RATES + " ORDER BY effective_from DESC, id DESC", RATE, feeId);
    }

    @Transactional
    public SavedRate saveRate(long feeId, Long id, RateInput input) {
        int version = RowVersion.required(input.version());
        BigDecimal price = input.unitPriceVnd();
        if (price == null || price.signum() <= 0 || price.stripTrailingZeros().scale() > 0
                || price.compareTo(new BigDecimal("999999999999")) > 0) {
            throw ApiException.validation("unitPriceVnd", "Đơn giá phải là số VNĐ nguyên dương, tối đa 12 chữ số.");
        }
        LocalDate start = date("effectiveFrom", input.effectiveFrom());
        LocalDate end = input.effectiveTo() == null ? null : date("effectiveTo", input.effectiveTo());
        if (end != null && !end.isAfter(start)) {
            throw ApiException.validation("effectiveTo", "Ngày hết hiệu lực phải sau ngày bắt đầu.");
        }
        // QĐ-V2-07: a price is entered in the unit of the fee the user saw, so it is guarded by the fee's version.
        RowVersion.check(fee(feeId, true).version(), version);
        List<Rate> existing = jdbc.query(SELECT_RATES, RATE, feeId);
        Long requestedId = id;
        boolean changed = id == null;
        if (id != null) {
            Rate previous = existing.stream().filter(rate -> rate.id() == requestedId).findFirst()
                    .orElseThrow(() -> missing("RATE_NOT_FOUND", "Không tìm thấy đơn giá của loại phí này.", "rateId"));
            changed = price.compareTo(previous.unitPriceVnd()) != 0 || !start.equals(previous.effectiveFrom())
                    || !Objects.equals(end, previous.effectiveTo());
            LocalDateTime lastIssue = jdbc.queryForObject(
                    "SELECT MAX(issued_at_utc) FROM receivables WHERE fee_rate_id=?",
                    LocalDateTime.class, id);
            if (lastIssue != null) {
                if (price.compareTo(previous.unitPriceVnd()) != 0 || !start.equals(previous.effectiveFrom())) {
                    throw conflict("RATE_ALREADY_USED", "Đơn giá đã dùng để phát hành. Không thể sửa giá hoặc ngày bắt đầu.", null);
                }
                LocalDate lastRateDate = lastIssue.atOffset(ZoneOffset.UTC)
                        .atZoneSameInstant(ZoneId.of("Asia/Ho_Chi_Minh")).toLocalDate();
                if (end != null && !end.isAfter(lastRateDate)) {
                    throw conflict("RATE_ALREADY_USED", "Mốc hết hiệu lực phải sau ngày áp giá của khoản đã phát hành gần nhất.", "effectiveTo");
                }
            }
        }
        for (Rate rate : existing) {
            if (!Objects.equals(id, rate.id())
                    && (end == null || rate.effectiveFrom().isBefore(end))
                    && (rate.effectiveTo() == null || start.isBefore(rate.effectiveTo()))) {
                throw conflict("RATE_OVERLAP", "Khoảng hiệu lực trùng với một đơn giá đã có.", "effectiveFrom");
            }
        }
        if (id == null) {
            id = insert("INSERT INTO fee_rates(fee_type_id,unit_price_vnd,effective_from,effective_to) VALUES (?,?,?,?)",
                    feeId, price, start, end);
        } else {
            jdbc.update("UPDATE fee_rates SET unit_price_vnd=?,effective_from=?,effective_to=? WHERE fee_type_id=? AND id=?",
                    price, start, end, feeId, id);
        }
        if (changed) {
            RowVersion.bump(jdbc, "fee_types", feeId, version);
            version++;
        }
        return new SavedRate(id, feeId, price.setScale(0), start, end, version);
    }

    @Transactional(readOnly = true)
    public List<Period> periods() {
        List<Period> periods = jdbc.query(SELECT_PERIODS + " ORDER BY period_code DESC", PERIOD);
        Map<Long, List<PeriodFee>> selections = periodFees(null);
        return periods.stream().map(period -> withFees(period, selections)).toList();
    }

    @Transactional(readOnly = true)
    public Period period(long id) {
        var periods = jdbc.query(SELECT_PERIODS + " WHERE id=?", PERIOD, id);
        if (periods.isEmpty()) {
            throw missing("PERIOD_NOT_FOUND", "Không tìm thấy kỳ thu.", "periodId");
        }
        return withFees(periods.getFirst(), periodFees(id));
    }

    @Transactional
    public Period createPeriod(PeriodInput input) {
        YearMonth month = month(input.periodCode());
        // QĐ-V2-11: chặn gõ nhầm năm, vì kỳ đã tạo không xóa được.
        if (month.isAfter(YearMonth.now(clock.withZone(ZoneId.of("Asia/Ho_Chi_Minh"))).plusMonths(12))) {
            throw ApiException.validation("periodCode", "Chỉ tạo kỳ thu trong vòng 12 tháng tới.");
        }
        LocalDate start = date("startsOn", input.startsOn());
        LocalDate end = date("endsBefore", input.endsBefore());
        if (!start.equals(month.atDay(1))) {
            throw ApiException.validation("startsOn", "Ngày bắt đầu phải là ngày đầu của tháng đã chọn.");
        }
        if (!end.equals(month.plusMonths(1).atDay(1))) {
            throw ApiException.validation("endsBefore", "Mốc kết thúc phải là ngày đầu tháng tiếp theo.");
        }
        List<PeriodFeeInput> assignments = input.fees();
        Set<Long> feeIds = validateAssignments(assignments);
        try {
            long id = insert("INSERT INTO billing_periods(period_code,starts_on,ends_before,status) VALUES (?,?,?,'OPEN')",
                    month.toString(), start, end);
            lockActiveFees(feeIds);
            insertAssignments(id, assignments);
            return period(id);
        } catch (DuplicateKeyException ex) {
            throw conflict("PERIOD_EXISTS", "Kỳ thu của tháng này đã tồn tại.", "periodCode");
        } catch (DataIntegrityViolationException ex) {
            throw ApiException.validation("fees", "Có căn hộ trong phạm vi tính phí không còn tồn tại.");
        }
    }

    record ClosedPeriod(String periodCode, String status) { }

    @Transactional
    public ClosedPeriod closePeriod(long id, long actorId, PeriodCloseInput input) {
        Period period = lockOpenPeriod(id);
        List<Long> confirmed = input == null ? null : input.unissuedFeeIds();
        if (confirmed != null) {
            Set<Long> confirmedIds = new HashSet<>(confirmed);
            if (confirmedIds.size() != confirmed.size()
                    || confirmedIds.stream().anyMatch(feeId -> feeId == null || feeId <= 0)) {
                throw ApiException.validation("unissuedFeeIds", "Cần danh sách mã loại phí chưa phát hành hợp lệ.");
            }
            // The period lock serializes issuance and scope edits. Lock fee status before reading the warning.
            jdbc.queryForList("""
                    SELECT f.id FROM billing_period_fees pf JOIN fee_types f ON f.id=pf.fee_type_id
                    WHERE pf.billing_period_id=? ORDER BY f.id FOR UPDATE OF f
                    """, Long.class, id);
            Set<Long> unissued = periodFees(id).getOrDefault(id, List.of()).stream()
                    .filter(fee -> fee.active() && !fee.issued() && !fee.targets().isEmpty())
                    .map(PeriodFee::id).collect(Collectors.toSet());
            if (!unissued.equals(confirmedIds)) {
                throw conflict("PERIOD_CLOSE_PREVIEW_CHANGED",
                        "Danh sách phí chưa phát hành đã thay đổi. Hãy xem lại trước khi đóng kỳ.", null);
            }
        }
        jdbc.update("""
                UPDATE billing_periods SET status='CLOSED', closed_at_utc=?, closed_by=? WHERE id=?
                """, LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC), actorId, id);
        return new ClosedPeriod(period.periodCode(), "CLOSED");
    }

    private Period lockOpenPeriod(long id) {
        var records = jdbc.query(SELECT_PERIODS + " WHERE id=? FOR UPDATE", PERIOD, id);
        if (records.isEmpty()) {
            throw missing("PERIOD_NOT_FOUND", "Không tìm thấy kỳ thu.", "periodId");
        }
        Period period = records.getFirst();
        if (!"OPEN".equals(period.status())) {
            throw conflict("PERIOD_CLOSED", "Kỳ thu đã đóng.", "periodId");
        }
        return period;
    }

    @Transactional
    public Period updatePeriodScope(long id, PeriodScopeInput input) {
        int version = RowVersion.required(input.version());
        if (input.scopeVersion() == null || !input.scopeVersion().matches("[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}")) {
            throw ApiException.validation("scopeVersion", "Cần phiên bản phạm vi của kỳ để cập nhật.");
        }
        Period current = withFees(lockOpenPeriod(id), periodFees(id));
        if (current.fees().stream().anyMatch(PeriodFee::issued)) {
            throw conflict("PERIOD_SCOPE_LOCKED", "Chỉ sửa phạm vi khi kỳ thu đang mở và chưa phát hành khoản nào.", null);
        }
        RowVersion.check(current.version(), version);
        if (!current.scopeVersion().equals(input.scopeVersion())) {
            throw conflict("PERIOD_SCOPE_CHANGED", "Phạm vi kỳ thu đã được cập nhật. Hãy tải lại trước khi sửa.", null);
        }
        List<PeriodFeeInput> assignments = input.fees();
        lockActiveFees(validateAssignments(assignments));
        if (sameScope(current, assignments)) {
            return current;
        }
        // HT3.12: giữ lại chỉ số đã nhập cho các căn vẫn còn trong phạm vi mới.
        List<Object[]> readings = jdbc.query(
                "SELECT fee_type_id, apartment_id, quantity, recorded_by, recorded_at_utc FROM utility_readings"
                        + " WHERE billing_period_id=?",
                (rs, row) -> new Object[] {id, rs.getLong("fee_type_id"), rs.getLong("apartment_id"),
                        rs.getBigDecimal("quantity"), rs.getLong("recorded_by"),
                        rs.getObject("recorded_at_utc", LocalDateTime.class)}, id);
        Set<String> kept = assignments.stream().flatMap(assignment -> assignment.apartmentIds().stream()
                .map(apartmentId -> assignment.feeTypeId() + ":" + apartmentId)).collect(Collectors.toSet());
        List<Object[]> restored = readings.stream().filter(row -> kept.contains(row[1] + ":" + row[2])).toList();
        int removalCount = readings.size() - restored.size();
        int confirmedCount = input.confirmedReadingRemovalCount() == null ? 0 : input.confirmedReadingRemovalCount();
        if (removalCount != confirmedCount) {
            throw new ReadingRemovalRequired(removalCount);
        }

        jdbc.update("DELETE FROM utility_readings WHERE billing_period_id=?", id);
        jdbc.update("DELETE FROM billing_targets WHERE billing_period_id=?", id);
        jdbc.update("DELETE FROM billing_period_fees WHERE billing_period_id=?", id);
        try {
            insertAssignments(id, assignments);
        } catch (DataIntegrityViolationException ex) {
            throw ApiException.validation("fees", "Có căn hộ trong phạm vi tính phí không còn tồn tại.");
        }
        if (!restored.isEmpty()) {
            jdbc.batchUpdate("""
                    INSERT INTO utility_readings(billing_period_id,fee_type_id,apartment_id,quantity,recorded_by,
                        recorded_at_utc) VALUES (?,?,?,?,?,?)
                    """, restored);
        }
        RowVersion.bump(jdbc, "billing_periods", id, version);
        return period(id);
    }

    /** Saving the scope that is already stored changes nothing, so the period keeps its version. */
    private static boolean sameScope(Period current, List<PeriodFeeInput> assignments) {
        Map<Long, Set<Long>> stored = current.fees().stream().collect(Collectors.toMap(PeriodFee::id,
                fee -> fee.targets().stream().map(Target::id).collect(Collectors.toSet())));
        Map<Long, Set<Long>> requested = assignments.stream().collect(Collectors.toMap(PeriodFeeInput::feeTypeId,
                assignment -> Set.copyOf(assignment.apartmentIds())));
        return stored.equals(requested);
    }

    private static Set<Long> validateAssignments(List<PeriodFeeInput> assignments) {
        if (assignments == null || assignments.isEmpty()) {
            throw ApiException.validation("fees", "Chọn ít nhất một loại phí và căn hộ áp dụng.");
        }
        Set<Long> feeIds = new HashSet<>();
        for (PeriodFeeInput assignment : assignments) {
            if (assignment == null || assignment.feeTypeId() == null || assignment.feeTypeId() <= 0
                    || !feeIds.add(assignment.feeTypeId())) {
                throw ApiException.validation("fees", "Mỗi loại phí hợp lệ chỉ xuất hiện một lần trong kỳ.");
            }
            List<Long> apartments = assignment.apartmentIds();
            if (apartments == null || apartments.isEmpty() || apartments.stream().anyMatch(id -> id == null || id <= 0)
                    || new HashSet<>(apartments).size() != apartments.size()) {
                throw ApiException.validation("fees", "Chọn ít nhất một căn có mã hợp lệ, mỗi căn một lần cho từng phí.");
            }
        }
        return feeIds;
    }

    private void lockActiveFees(Set<Long> feeIds) {
        for (long feeId : feeIds.stream().sorted().toList()) {
            if (!fee(feeId, true).active()) {
                throw ApiException.validation("fees", "Có loại phí đã ngừng sử dụng.");
            }
        }
    }

    private void insertAssignments(long id, List<PeriodFeeInput> assignments) {
        for (PeriodFeeInput assignment : assignments) {
            jdbc.update("INSERT INTO billing_period_fees(billing_period_id,fee_type_id) VALUES (?,?)",
                    id, assignment.feeTypeId());
            jdbc.batchUpdate("INSERT INTO billing_targets(billing_period_id,fee_type_id,apartment_id) VALUES (?,?,?)",
                    assignment.apartmentIds().stream()
                            .map(apartmentId -> new Object[] {id, assignment.feeTypeId(), apartmentId}).toList());
        }
    }

    private Fee fee(long id, boolean lock) {
        var rows = jdbc.query(SELECT_FEES + " WHERE id=?" + (lock ? " FOR UPDATE" : ""), FEE, id);
        if (rows.isEmpty()) {
            throw missing("FEE_NOT_FOUND", "Không tìm thấy loại phí.", "feeTypeId");
        }
        return rows.getFirst();
    }

    private Map<Long, List<PeriodFee>> periodFees(Long periodId) {
        String sql = """
                SELECT pf.billing_period_id, f.id AS fee_id, f.code AS fee_code, f.name, f.calculation_method,
                    f.active, a.id AS apartment_id, a.code AS apartment_code,
                    EXISTS (SELECT 1 FROM receivables r WHERE r.billing_period_id=pf.billing_period_id
                        AND r.fee_type_id=pf.fee_type_id) AS issued
                FROM billing_period_fees pf JOIN fee_types f ON f.id=pf.fee_type_id
                LEFT JOIN billing_targets t ON t.billing_period_id=pf.billing_period_id AND t.fee_type_id=f.id
                LEFT JOIN apartments a ON a.id=t.apartment_id
                """;
        Map<Long, Map<Long, PeriodFee>> grouped = jdbc.query(
                sql + (periodId == null ? "" : " WHERE pf.billing_period_id=?")
                        + " ORDER BY pf.billing_period_id, f.code, a.code",
                rs -> {
                    Map<Long, Map<Long, PeriodFee>> result = new LinkedHashMap<>();
                    while (rs.next()) {
                        long feeId = rs.getLong("fee_id");
                        Map<Long, PeriodFee> fees = result.computeIfAbsent(rs.getLong("billing_period_id"),
                                key -> new LinkedHashMap<>());
                        PeriodFee item = fees.get(feeId);
                        if (item == null) {
                            item = new PeriodFee(feeId, rs.getString("fee_code"), rs.getString("name"),
                                    rs.getString("calculation_method"), rs.getBoolean("active"),
                                    rs.getBoolean("issued"), new ArrayList<>());
                            fees.put(feeId, item);
                        }
                        Long apartmentId = rs.getObject("apartment_id", Long.class);
                        if (apartmentId != null) {
                            item.targets().add(new Target(apartmentId, rs.getString("apartment_code")));
                        }
                    }
                    return result;
                }, periodId == null ? new Object[0] : new Object[] {periodId});
        Map<Long, List<PeriodFee>> result = new LinkedHashMap<>();
        grouped.forEach((id, fees) -> result.put(id, List.copyOf(fees.values())));
        return result;
    }

    private static Period withFees(Period period, Map<Long, List<PeriodFee>> fees) {
        return new Period(period.id(), period.periodCode(), period.startsOn(), period.endsBefore(),
                period.status(), period.version(), fees.getOrDefault(period.id(), List.of()));
    }

    private long insert(String sql, Object... arguments) {
        var key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int index = 0; index < arguments.length; index++) {
                statement.setObject(index + 1, arguments[index]);
            }
            return statement;
        }, key);
        return Objects.requireNonNull(key.getKey()).longValue();
    }

    private static YearMonth month(String value) {
        try {
            if (value != null && value.matches("[1-9][0-9]{3}-(0[1-9]|1[0-2])")) {
                return YearMonth.parse(value);
            }
        } catch (DateTimeParseException ex) {
            throw ApiException.validation("periodCode", "Nhập kỳ thu theo định dạng YYYY-MM.");
        }
        throw ApiException.validation("periodCode", "Nhập kỳ thu theo định dạng YYYY-MM.");
    }

    private static LocalDate date(String field, String value) {
        try {
            if (value != null && value.matches("[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}")) {
                return LocalDate.parse(value);
            }
        } catch (DateTimeParseException ex) {
            throw ApiException.validation(field, "Nhập ngày hợp lệ theo định dạng YYYY-MM-DD.");
        }
        throw ApiException.validation(field, "Nhập ngày hợp lệ theo định dạng YYYY-MM-DD.");
    }

    private static String requiredText(String field, String value, int limit) {
        if (value == null || value.isBlank() || value.strip().length() > limit) {
            throw ApiException.validation(field, "Nhập giá trị có độ dài từ 1 đến " + limit + " ký tự.");
        }
        return value.strip();
    }

    private static ApiException conflict(String code, String message, String field) {
        return new ApiException(HttpStatus.CONFLICT, code, message, field);
    }

    private static ApiException missing(String code, String message, String field) {
        return new ApiException(HttpStatus.NOT_FOUND, code, message, field);
    }

    record FeeInput(String code, String name, String calculationMethod, Boolean active, JsonNode version) { }
    record RateInput(BigDecimal unitPriceVnd, String effectiveFrom, String effectiveTo, JsonNode version) { }
    record PeriodInput(String periodCode, String startsOn, String endsBefore, List<PeriodFeeInput> fees) { }
    record PeriodCloseInput(List<Long> unissuedFeeIds) { }
    record PeriodScopeInput(String scopeVersion, List<PeriodFeeInput> fees, Integer confirmedReadingRemovalCount,
            JsonNode version) { }

    static final class ReadingRemovalRequired extends ApiException {
        private final int count;

        ReadingRemovalRequired(int count) {
            super(HttpStatus.CONFLICT, "READING_REMOVAL_CONFIRMATION_REQUIRED", count == 0
                    ? "Phạm vi mới hiện không xóa chỉ số nào. Hãy lưu lại để tiếp tục."
                    : "Phạm vi mới sẽ xóa %d chỉ số đã lưu. Hãy xác nhận trước khi tiếp tục.".formatted(count), null);
            this.count = count;
        }

        int count() { return count; }
    }
    record PeriodFeeInput(Long feeTypeId, List<Long> apartmentIds) { }
    record Fee(long id, String code, String name, String calculationMethod, boolean active, int version) { }
    record Rate(long id, long feeTypeId, BigDecimal unitPriceVnd, LocalDate effectiveFrom, LocalDate effectiveTo) { }
    /** A saved price and the new version of its fee, needed for the next price change from the same screen. */
    record SavedRate(long id, long feeTypeId, BigDecimal unitPriceVnd, LocalDate effectiveFrom, LocalDate effectiveTo,
            int feeVersion) { }
    record Period(long id, String periodCode, LocalDate startsOn, LocalDate endsBefore, String status, int version,
            List<PeriodFee> fees) {
        @JsonProperty("scopeVersion")
        public String scopeVersion() {
            String scope = fees.stream().sorted(java.util.Comparator.comparingLong(PeriodFee::id))
                    .map(fee -> fee.id() + ":" + fee.targets().stream().map(Target::id).sorted()
                            .map(String::valueOf).collect(Collectors.joining(",")))
                    .collect(Collectors.joining("|"));
            return UUID.nameUUIDFromBytes((id + "|" + scope).getBytes(StandardCharsets.UTF_8)).toString();
        }
    }
    record PeriodFee(long id, String code, String name, String calculationMethod, boolean active, boolean issued,
            List<Target> targets) { }
    record Target(long id, String code) { }
}
