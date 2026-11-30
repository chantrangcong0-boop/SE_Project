package com.example.backend.billing;

import java.util.List;
import com.example.backend.auth.UserDto;
import com.example.backend.billing.ReceivableService.Preview;
import com.example.backend.billing.ReceivableService.Receivable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/receivables")
class ReceivableController {
    private final ReceivableService service;

    ReceivableController(ReceivableService service) {
        this.service = service;
    }

    @PostMapping("/preview")
    Preview preview(@RequestBody Selection selection) {
        return service.preview(selection.periodId(), selection.feeTypeId());
    }

    @PostMapping("/issue")
    @ResponseStatus(HttpStatus.CREATED)
    List<Receivable> issue(@RequestBody Selection selection, @AuthenticationPrincipal UserDto actor) {
        return service.issue(selection.periodId(), selection.feeTypeId(), actor.id(), selection.previewKey());
    }

    @GetMapping
    List<Receivable> list(@RequestParam Long periodId) {
        return service.list(periodId);
    }

    record Selection(Long periodId, Long feeTypeId, String previewKey) { }
}
