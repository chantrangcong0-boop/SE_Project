package com.example.backend.billing;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.auth.UserDto;

/** HT3.12: nhập chỉ số cho loại phí thu hộ per_unit. */
@RestController
class UtilityReadingController {
    private final UtilityReadingService readings;

    UtilityReadingController(UtilityReadingService readings) {
        this.readings = readings;
    }

    @GetMapping("/api/v1/billing/periods/{periodId}/fees/{feeTypeId}/readings")
    List<UtilityReadingService.Reading> list(@PathVariable long periodId, @PathVariable long feeTypeId) {
        return readings.list(periodId, feeTypeId);
    }

    @PostMapping(path = "/api/v1/billing/periods/{periodId}/fees/{feeTypeId}/readings",
            consumes = MediaType.APPLICATION_JSON_VALUE)
    List<UtilityReadingService.Reading> save(@PathVariable long periodId, @PathVariable long feeTypeId,
            @RequestBody UtilityReadingService.ReadingsInput input, @AuthenticationPrincipal UserDto actor) {
        return readings.save(periodId, feeTypeId, input, actor.id());
    }
}
