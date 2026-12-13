package com.example.backend.statistics;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.annotation.JsonProperty;

/** HT3.15: số liệu tổng hợp cho trang thống kê (nhân khẩu, phương tiện, thu phí, đóng góp). */
@Service
public class StatisticsService {
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public StatisticsService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Overview overview() {
        LocalDate today = LocalDate.now(clock.withZone(ZONE));
        long apartments = count("SELECT COUNT(*) FROM apartments");
        long occupied = count("SELECT COUNT(DISTINCT apartment_id) FROM residents WHERE status = 'ACTIVE'");

        Map<String, Long> gender = ordered("MALE", "FEMALE", "OTHER", "UNKNOWN");
        Map<String, Long> ages = ordered("UNDER_18", "FROM_18_TO_59", "FROM_60", "UNKNOWN");
        jdbc.query("SELECT gender, date_of_birth FROM residents WHERE status = 'ACTIVE'", rs -> {
            String value = rs.getString("gender");
            gender.merge(value == null ? "UNKNOWN" : value, 1L, Long::sum);
            LocalDate born = rs.getObject("date_of_birth", LocalDate.class);
            String group = "UNKNOWN";
            if (born != null) {
                int age = Period.between(born, today).getYears();
                group = age < 18 ? "UNDER_18" : age < 60 ? "FROM_18_TO_59" : "FROM_60";
            }
            ages.merge(group, 1L, Long::sum);
        });
        long residents = gender.values().stream().mapToLong(Long::longValue).sum();

        Map<String, Long> registrations = ordered("TEMP_RESIDENCE", "TEMP_ABSENCE");
        jdbc.query("""
                SELECT r.kind, COUNT(*) AS total FROM resident_registrations r
                JOIN residents p ON p.id = r.resident_id AND p.status = 'ACTIVE'
                WHERE r.starts_on <= ? AND (r.ends_on IS NULL OR r.ends_on >= ?) GROUP BY r.kind
                """, rs -> { registrations.put(rs.getString("kind"), rs.getLong("total")); }, today, today);

        Map<String, Long> vehicles = ordered("MOTORBIKE", "CAR", "BICYCLE");
        jdbc.query("SELECT vehicle_type, COUNT(*) AS total FROM vehicles WHERE status = 'ACTIVE' GROUP BY vehicle_type",
                rs -> { vehicles.put(rs.getString("vehicle_type"), rs.getLong("total")); });

        List<PeriodCollection> periods = jdbc.query("""
                SELECT p.id, p.period_code, p.status,
                    (SELECT COUNT(*) FROM receivables r WHERE r.billing_period_id = p.id) AS receivables,
                    (SELECT COALESCE(SUM(r.amount_vnd), 0) FROM receivables r WHERE r.billing_period_id = p.id) AS due,
                    (SELECT COALESCE(SUM(x.amount_vnd), 0) FROM receivable_payments x
                        JOIN receivables r ON r.id = x.receivable_id
                        WHERE r.billing_period_id = p.id
                          AND NOT EXISTS (SELECT 1 FROM payment_voids v WHERE v.payment_id = x.id)) AS paid
                FROM billing_periods p ORDER BY p.starts_on DESC, p.id DESC
                """, (rs, row) -> new PeriodCollection(rs.getLong("id"), rs.getString("period_code"),
                rs.getString("status"), rs.getLong("receivables"), rs.getBigDecimal("due"), rs.getBigDecimal("paid")));

        List<CampaignTotal> donations = jdbc.query("""
                SELECT c.id, c.code, c.name, c.status, COUNT(d.id) AS donations,
                    COALESCE(SUM(d.amount_vnd), 0) AS total
                FROM donation_campaigns c LEFT JOIN donations d ON d.campaign_id = c.id
                GROUP BY c.id, c.code, c.name, c.status, c.starts_on ORDER BY c.starts_on DESC, c.id DESC
                """, (rs, row) -> new CampaignTotal(rs.getLong("id"), rs.getString("code"), rs.getString("name"),
                rs.getString("status"), rs.getLong("donations"), rs.getBigDecimal("total")));

        return new Overview(today, apartments, occupied, residents, gender, ages, registrations, vehicles,
                periods, donations);
    }

    private long count(String sql) {
        Long value = jdbc.queryForObject(sql, Long.class);
        return value == null ? 0 : value;
    }

    private static Map<String, Long> ordered(String... keys) {
        Map<String, Long> map = new LinkedHashMap<>();
        for (String key : keys) {
            map.put(key, 0L);
        }
        return map;
    }

    public record Overview(LocalDate asOf, long apartmentCount, long occupiedApartmentCount, long residentCount,
                           Map<String, Long> residentsByGender, Map<String, Long> residentsByAge,
                           Map<String, Long> activeRegistrations, Map<String, Long> activeVehicles,
                           List<PeriodCollection> collection, List<CampaignTotal> donations) { }

    public record PeriodCollection(long periodId, String periodCode, String status, long receivableCount,
                                   BigDecimal due, BigDecimal paid) {
        @JsonProperty("dueVndExact")
        public String dueVndExact() { return due.toPlainString(); }

        @JsonProperty("paidVndExact")
        public String paidVndExact() { return paid.toPlainString(); }
    }

    public record CampaignTotal(long campaignId, String code, String name, String status, long donationCount,
                                BigDecimal total) {
        @JsonProperty("totalVndExact")
        public String totalVndExact() { return total.toPlainString(); }
    }
}
