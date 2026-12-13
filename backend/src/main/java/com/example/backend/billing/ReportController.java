package com.example.backend.billing;

import java.nio.charset.StandardCharsets;
import com.example.backend.billing.ReportService.ApartmentDebt;
import com.example.backend.billing.ReportService.PeriodReport;
import com.example.backend.common.ApiException;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
class ReportController {
    private static final MediaType CSV = new MediaType("text", "csv", StandardCharsets.UTF_8);
    private final ReportService reports;

    ReportController(ReportService reports) {
        this.reports = reports;
    }

    @GetMapping("/reports/periods/{periodId}")
    PeriodReport period(@PathVariable Long periodId, @RequestParam(required = false) String apartmentCode,
            @RequestParam(required = false) String feeCode, @RequestParam(required = false) String status) {
        return reports.period(periodId, apartmentCode, feeCode, status);
    }

    @GetMapping("/reports/periods/{periodId}/export.csv")
    ResponseEntity<byte[]> export(@PathVariable Long periodId, @RequestParam(required = false) String apartmentCode,
            @RequestParam(required = false) String feeCode, @RequestParam(required = false) String status,
            @RequestParam(required = false) String csvVersion) {
        PeriodReport report = reports.period(periodId, apartmentCode, feeCode, status);
        byte[] content = ReportService.csv(report).getBytes(StandardCharsets.UTF_8);
        if (csvVersion != null && !csvVersion.equals(ReportService.csvVersion(content))) {
            throw new ApiException(HttpStatus.CONFLICT, "REPORT_CHANGED",
                    "Số liệu báo cáo đã thay đổi. Hãy tải lại báo cáo rồi xuất CSV.", null);
        }
        return ResponseEntity.ok().contentType(CSV)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("bao-cao-" + report.periodCode() + ".csv").build().toString())
                .body(content);
    }

    @GetMapping("/apartments/{apartmentId}/receivables")
    ApartmentDebt apartment(@PathVariable Long apartmentId) {
        return reports.apartment(apartmentId);
    }
}
