package com.example.backend.billing;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.example.backend.billing.PaymentReadService.Balance;
import com.example.backend.billing.PaymentReadService.PaymentStatus;
import com.example.backend.common.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ReportService {
    private final PaymentReadService payments;

    ReportService(PaymentReadService payments) {
        this.payments = payments;
    }

    public PeriodReport period(Long periodId, String apartmentCode, String feeCode, String status) {
        PaymentStatus selected = parseStatus(status);
        String periodCode = payments.periodCode(periodId);
        List<Balance> rows = payments.periodBalances(periodId).stream()
                .filter(row -> containsCode(row.apartmentCode(), apartmentCode)
                        && matches(row.feeCode(), feeCode)
                        && (selected == null || row.paymentStatus() == selected))
                .toList();
        return new PeriodReport(periodId, periodCode, totals(rows), counts(rows), rows);
    }

    public ApartmentDebt apartment(Long apartmentId) {
        String apartmentCode = payments.apartmentCode(apartmentId);
        List<Balance> rows = payments.apartmentBalances(apartmentId);
        return new ApartmentDebt(apartmentId, apartmentCode, totals(rows), rows);
    }

    static String csv(PeriodReport report) {
        var csv = new StringBuilder("\uFEFFKỳ,Căn hộ,Loại phí,Phải thu,Đã thu,Còn nợ,Trạng thái\r\n");
        for (Balance row : report.rows()) {
            csv.append(cell(row.periodCode())).append(',')
                    .append(cell(row.apartmentCode())).append(',')
                    .append(cell(row.feeCode())).append(',')
                    .append(row.receivableAmountVndExact()).append(',')
                    .append(row.paidVndExact()).append(',')
                    .append(row.remainingVndExact()).append(',')
                    .append(switch (row.paymentStatus()) {
                        case UNPAID -> "Chưa thu";
                        case PARTIALLY_PAID -> "Thu một phần";
                        case PAID -> "Đã thu đủ";
                    }).append("\r\n");
        }
        return csv.toString();
    }

    static String csvVersion(byte[] content) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }

    private static String cell(String value) {
        String start = value.stripLeading();
        // Codes may be user-defined. Keep formula-like text inert when opened in a spreadsheet.
        if ((!start.isEmpty() && "=+-@＝＋－＠".indexOf(start.charAt(0)) >= 0)
                || value.startsWith("\t") || value.startsWith("\r") || value.startsWith("\n")) {
            value = "'" + value;
        }
        if (value.contains(",") || value.contains("\"") || value.contains("\r") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    private static PaymentStatus parseStatus(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return PaymentStatus.valueOf(value.strip());
        } catch (IllegalArgumentException ex) {
            throw ApiException.validation("status", "Trạng thái thanh toán không hợp lệ.");
        }
    }

    private static boolean containsCode(String actual, String filter) {
        return filter == null || actual.toUpperCase(Locale.ROOT).contains(filter.strip().toUpperCase(Locale.ROOT));
    }

    private static boolean matches(String actual, String filter) {
        return filter == null || filter.isBlank() || actual.equalsIgnoreCase(filter.strip());
    }

    private static Totals totals(List<Balance> rows) {
        BigInteger amount = BigInteger.ZERO;
        BigInteger paid = BigInteger.ZERO;
        BigInteger remaining = BigInteger.ZERO;
        for (Balance row : rows) {
            amount = amount.add(new BigInteger(row.receivableAmountVndExact()));
            paid = paid.add(new BigInteger(row.paidVndExact()));
            remaining = remaining.add(new BigInteger(row.remainingVndExact()));
        }
        return new Totals(amount.toString(), paid.toString(), remaining.toString());
    }

    private static Counts counts(List<Balance> rows) {
        int unpaid = 0;
        int partial = 0;
        int paid = 0;
        for (Balance row : rows) {
            switch (row.paymentStatus()) {
                case UNPAID -> unpaid++;
                case PARTIALLY_PAID -> partial++;
                case PAID -> paid++;
            }
        }
        return new Counts(unpaid, partial, paid);
    }

    record Totals(String amountVndExact, String paidVndExact, String remainingVndExact) { }

    record Counts(int UNPAID, int PARTIALLY_PAID, int PAID) { }

    record PeriodReport(long periodId, String periodCode, Totals totals, Counts counts, List<Balance> rows) {
        @JsonProperty("csvVersion")
        String csvVersion() {
            return ReportService.csvVersion(csv(this).getBytes(StandardCharsets.UTF_8));
        }
    }

    record ApartmentDebt(long apartmentId, String apartmentCode, Totals totals, List<Balance> rows) { }
}
