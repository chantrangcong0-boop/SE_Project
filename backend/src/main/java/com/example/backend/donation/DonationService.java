package com.example.backend.donation;

import java.math.BigDecimal;
import java.sql.Statement;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.ApiException;
import com.fasterxml.jackson.annotation.JsonProperty;

/** HT3.12: đợt đóng góp tự nguyện và các khoản đóng góp theo căn hộ. */
@Service
public class DonationService {

    private static final ZoneId LOCAL_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String SELECT_CAMPAIGNS = """
            SELECT c.id, c.code, c.name, c.description, c.starts_on, c.ends_on, c.status,
                COUNT(d.id) AS donation_count, COALESCE(SUM(d.amount_vnd), 0) AS total_vnd,
                COUNT(DISTINCT d.apartment_id) AS apartment_count
            FROM donation_campaigns c LEFT JOIN donations d ON d.campaign_id = c.id
            """;
    private static final String GROUP_CAMPAIGNS = """
             GROUP BY c.id, c.code, c.name, c.description, c.starts_on, c.ends_on, c.status
            """;
    private static final RowMapper<Campaign> CAMPAIGN = (rs, row) -> new Campaign(
            rs.getLong("id"), rs.getString("code"), rs.getString("name"), rs.getString("description"),
            rs.getObject("starts_on", LocalDate.class), rs.getObject("ends_on", LocalDate.class),
            rs.getString("status"), rs.getLong("donation_count"), rs.getLong("apartment_count"),
            rs.getBigDecimal("total_vnd"));
    private static final String SELECT_DONATIONS = """
            SELECT d.id, d.campaign_id, d.apartment_id, a.code AS apartment_code, d.amount_vnd, d.payment_method,
                d.contributor_name, d.note, d.recorded_at_utc
            FROM donations d JOIN apartments a ON a.id = d.apartment_id
            """;
    private static final RowMapper<Donation> DONATION = (rs, row) -> new Donation(
            rs.getLong("id"), rs.getLong("campaign_id"), rs.getLong("apartment_id"), rs.getString("apartment_code"),
            rs.getBigDecimal("amount_vnd"), rs.getString("payment_method"), rs.getString("contributor_name"),
            rs.getString("note"), rs.getObject("recorded_at_utc", LocalDateTime.class).toInstant(ZoneOffset.UTC));

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public DonationService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Campaign> campaigns() {
        return jdbc.query(SELECT_CAMPAIGNS + GROUP_CAMPAIGNS + " ORDER BY c.starts_on DESC, c.id DESC", CAMPAIGN);
    }

    @Transactional
    public Campaign createCampaign(CampaignInput input, long actorId) {
        if (input == null) {
            throw ApiException.badBody();
        }
        String code = text(input.code(), "code", 32, true);
        code = code.toUpperCase(Locale.ROOT);
        if (!code.matches("[A-Z0-9][A-Z0-9_-]{0,31}")) {
            throw ApiException.validation("code", "Mã đợt dùng chữ A–Z, số, dấu gạch ngang hoặc gạch dưới.");
        }
        String name = text(input.name(), "name", 120, true);
        String description = text(input.description(), "description", 1000, false);
        LocalDate startsOn = date(input.startsOn(), "startsOn", true);
        LocalDate endsOn = date(input.endsOn(), "endsOn", false);
        if (endsOn != null && endsOn.isBefore(startsOn)) {
            throw ApiException.validation("endsOn", "Ngày kết thúc không được trước ngày bắt đầu.");
        }
        var keys = new GeneratedKeyHolder();
        String finalCode = code;
        try {
            jdbc.update(connection -> {
                var statement = connection.prepareStatement("""
                        INSERT INTO donation_campaigns (code, name, description, starts_on, ends_on, status,
                            created_by, created_at_utc) VALUES (?, ?, ?, ?, ?, 'OPEN', ?, ?)
                        """, Statement.RETURN_GENERATED_KEYS);
                statement.setString(1, finalCode);
                statement.setString(2, name);
                statement.setString(3, description);
                statement.setObject(4, startsOn);
                statement.setObject(5, endsOn);
                statement.setLong(6, actorId);
                statement.setObject(7, LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC));
                return statement;
            }, keys);
        } catch (DuplicateKeyException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_CODE_EXISTS", "Mã đợt đóng góp đã tồn tại.", "code");
        }
        return campaign(keys.getKey().longValue());
    }

    @Transactional
    public Campaign closeCampaign(long id) {
        Campaign campaign = lockCampaign(id);
        if (!"OPEN".equals(campaign.status())) {
            throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_CLOSED", "Đợt đóng góp đã kết thúc.", null);
        }
        jdbc.update("UPDATE donation_campaigns SET status = 'CLOSED', closed_at_utc = ? WHERE id = ?",
                LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC), id);
        return campaign(id);
    }

    @Transactional(readOnly = true)
    public List<Donation> donations(long campaignId) {
        campaign(campaignId);
        return jdbc.query(SELECT_DONATIONS + " WHERE d.campaign_id = ? ORDER BY d.recorded_at_utc DESC, d.id DESC",
                DONATION, campaignId);
    }

    @Transactional
    public Donation record(long campaignId, DonationInput input, long actorId) {
        if (input == null) {
            throw ApiException.badBody();
        }
        if (input.apartmentId() == null || input.apartmentId() <= 0) {
            throw ApiException.validation("apartmentId", "Chọn căn hộ đóng góp.");
        }
        if (input.amountVndExact() == null || !input.amountVndExact().matches("[1-9][0-9]{0,17}")) {
            throw ApiException.validation("amountVndExact", "Số tiền phải là chuỗi số nguyên dương, tối đa 18 chữ số.");
        }
        if (!"CASH".equals(input.paymentMethod()) && !"TRANSFER".equals(input.paymentMethod())) {
            throw ApiException.validation("paymentMethod", "Chọn tiền mặt hoặc chuyển khoản.");
        }
        if (input.clientRequestId() == null || !input.clientRequestId().matches("[A-Za-z0-9_-]{1,128}")) {
            throw ApiException.validation("clientRequestId", "Mã yêu cầu không hợp lệ.");
        }
        String contributor = text(input.contributorName(), "contributorName", 120, false);
        String note = text(input.note(), "note", 1000, false);
        Campaign campaign = lockCampaign(campaignId);
        if (!"OPEN".equals(campaign.status())) {
            throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_CLOSED", "Đợt đóng góp đã kết thúc.", null);
        }
        if (jdbc.queryForList("SELECT id FROM apartments WHERE id = ?", Long.class, input.apartmentId()).isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ.", "apartmentId");
        }
        if (!jdbc.queryForList("SELECT id FROM donations WHERE campaign_id = ? AND client_request_id = ?",
                Long.class, campaignId, input.clientRequestId()).isEmpty()) {
            throw duplicateRequest();
        }
        LocalDate today = LocalDate.now(clock.withZone(LOCAL_ZONE));
        if (today.isBefore(campaign.startsOn())) {
            throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_NOT_STARTED", "Đợt đóng góp chưa bắt đầu.", null);
        }
        if (campaign.endsOn() != null && today.isAfter(campaign.endsOn())) {
            throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_ENDED", "Đợt đóng góp đã qua ngày kết thúc.", null);
        }
        var keys = new GeneratedKeyHolder();
        try {
            jdbc.update(connection -> {
                var statement = connection.prepareStatement("""
                        INSERT INTO donations (campaign_id, apartment_id, amount_vnd, payment_method, contributor_name,
                            note, client_request_id, recorded_at_utc, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, Statement.RETURN_GENERATED_KEYS);
                statement.setLong(1, campaignId);
                statement.setLong(2, input.apartmentId());
                statement.setBigDecimal(3, new BigDecimal(input.amountVndExact()));
                statement.setString(4, input.paymentMethod());
                statement.setString(5, contributor);
                statement.setString(6, note);
                statement.setString(7, input.clientRequestId());
                statement.setObject(8, LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC));
                statement.setLong(9, actorId);
                return statement;
            }, keys);
        } catch (DuplicateKeyException ex) {
            throw duplicateRequest();
        }
        return jdbc.query(SELECT_DONATIONS + " WHERE d.id = ?", DONATION, keys.getKey().longValue()).getFirst();
    }

    private Campaign lockCampaign(long id) {
        if (jdbc.queryForList("SELECT id FROM donation_campaigns WHERE id = ? FOR UPDATE", Long.class, id).isEmpty()) {
            throw notFound();
        }
        return campaign(id);
    }

    private Campaign campaign(long id) {
        return jdbc.query(SELECT_CAMPAIGNS + " WHERE c.id = ?" + GROUP_CAMPAIGNS, CAMPAIGN, id).stream().findFirst()
                .orElseThrow(DonationService::notFound);
    }

    private static String text(String value, String field, int max, boolean required) {
        String text = value == null ? "" : value.strip();
        if (text.isEmpty()) {
            if (required) {
                throw ApiException.validation(field, "Vui lòng nhập thông tin này.");
            }
            return null;
        }
        if (text.codePointCount(0, text.length()) > max) {
            throw ApiException.validation(field, "Tối đa " + max + " ký tự.");
        }
        return text;
    }

    private static LocalDate date(String value, String field, boolean required) {
        if (value == null || value.isBlank()) {
            if (required) {
                throw ApiException.validation(field, "Vui lòng chọn ngày.");
            }
            return null;
        }
        String message = "Ngày phải theo dạng YYYY-MM-DD.";
        if (!value.matches("[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}")) {
            throw ApiException.validation(field, message);
        }
        try {
            return LocalDate.parse(value);
        } catch (java.time.format.DateTimeParseException ex) {
            throw ApiException.validation(field, message);
        }
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Không tìm thấy đợt đóng góp.", "campaignId");
    }

    private static ApiException duplicateRequest() {
        return new ApiException(HttpStatus.CONFLICT, "DUPLICATE_REQUEST", "Khoản đóng góp này đã được ghi nhận.",
                "clientRequestId");
    }

    public record CampaignInput(String code, String name, String description, String startsOn, String endsOn) { }

    public record DonationInput(Long apartmentId, String amountVndExact, String paymentMethod, String contributorName,
                                String note, String clientRequestId) { }

    public record Campaign(long id, String code, String name, String description, LocalDate startsOn,
                           LocalDate endsOn, String status, long donationCount, long apartmentCount,
                           BigDecimal totalVnd) {
        @JsonProperty("totalVndExact")
        public String totalVndExact() { return totalVnd.toPlainString(); }
    }

    public record Donation(long id, long campaignId, long apartmentId, String apartmentCode, BigDecimal amountVnd,
                           String paymentMethod, String contributorName, String note, java.time.Instant recordedAt) {
        @JsonProperty("amountVndExact")
        public String amountVndExact() { return amountVnd.toPlainString(); }
    }
}
