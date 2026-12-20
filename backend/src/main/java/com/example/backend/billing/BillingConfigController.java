package com.example.backend.billing;

import java.util.List;
import com.example.backend.auth.UserDto;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.example.backend.billing.BillingConfigService.Fee;
import com.example.backend.billing.BillingConfigService.FeeInput;
import com.example.backend.billing.BillingConfigService.PeriodCloseInput;
import com.example.backend.billing.BillingConfigService.Period;
import com.example.backend.billing.BillingConfigService.PeriodInput;
import com.example.backend.billing.BillingConfigService.PeriodScopeInput;
import com.example.backend.billing.BillingConfigService.Rate;
import com.example.backend.billing.BillingConfigService.RateInput;
import com.example.backend.billing.BillingConfigService.SavedRate;
import com.example.backend.billing.BillingConfigService.ReadingRemovalRequired;
import com.example.backend.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/billing")
class BillingConfigController {
    private final BillingConfigService service;

    BillingConfigController(BillingConfigService service) {
        this.service = service;
    }

    @GetMapping("/fees")
    List<Fee> fees() {
        return service.fees();
    }

    @PostMapping("/fees")
    @ResponseStatus(HttpStatus.CREATED)
    Fee createFee(@RequestBody FeeInput input) {
        return service.saveFee(null, input);
    }

    @PatchMapping("/fees/{feeId}")
    Fee updateFee(@PathVariable("feeId") long feeId, @RequestBody FeeInput input) {
        return service.saveFee(positiveId(feeId, "feeId"), input);
    }

    @GetMapping("/fees/{feeId}/rates")
    List<Rate> rates(@PathVariable("feeId") long feeId) {
        return service.rates(positiveId(feeId, "feeId"));
    }

    @PostMapping("/fees/{feeId}/rates")
    @ResponseStatus(HttpStatus.CREATED)
    SavedRate createRate(@PathVariable("feeId") long feeId, @RequestBody RateInput input) {
        return service.saveRate(positiveId(feeId, "feeId"), null, input);
    }

    @PatchMapping("/fees/{feeId}/rates/{rateId}")
    SavedRate updateRate(@PathVariable("feeId") long feeId, @PathVariable("rateId") long rateId,
            @RequestBody RateInput input) {
        return service.saveRate(positiveId(feeId, "feeId"), positiveId(rateId, "rateId"), input);
    }

    @GetMapping("/periods")
    List<Period> periods() {
        return service.periods();
    }

    @GetMapping("/periods/{periodId}")
    Period period(@PathVariable("periodId") long periodId) {
        return service.period(positiveId(periodId, "periodId"));
    }

    @PostMapping("/periods")
    @ResponseStatus(HttpStatus.CREATED)
    Period createPeriod(@RequestBody PeriodInput input) {
        return service.createPeriod(input);
    }

    @PostMapping("/periods/{periodId}/close")
    BillingConfigService.ClosedPeriod closePeriod(@PathVariable long periodId, @AuthenticationPrincipal UserDto actor,
            @RequestBody(required = false) PeriodCloseInput input) {
        return service.closePeriod(periodId, actor.id(), input);
    }

    @PatchMapping("/periods/{periodId}/scope")
    Period updatePeriodScope(@PathVariable("periodId") long periodId, @RequestBody PeriodScopeInput input) {
        return service.updatePeriodScope(positiveId(periodId, "periodId"), input);
    }

    @ExceptionHandler(ReadingRemovalRequired.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    ReadingRemovalWarning readingRemovalWarning(ReadingRemovalRequired failure) {
        return new ReadingRemovalWarning(failure.getCode(), failure.getMessage(), failure.count());
    }

    record ReadingRemovalWarning(String code, String message, int readingRemovalCount) { }

    private static long positiveId(long id, String field) {
        if (id <= 0) throw ApiException.validation(field, "ID phải là số nguyên dương.");
        return id;
    }
}
