package com.example.backend.billing;

import java.math.BigDecimal;
import java.util.regex.Pattern;
import com.example.backend.auth.UserDto;
import com.example.backend.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class PaymentWriteController {
    private static final Pattern AMOUNT = Pattern.compile("[1-9][0-9]{0,17}");
    private static final Pattern REQUEST_ID = Pattern.compile("[A-Za-z0-9_-]{1,128}");
    private final PaymentWriteService service;

    PaymentWriteController(PaymentWriteService service) {
        this.service = service;
    }

    @PostMapping(path = "/api/v1/receivables/{receivableId}/payments", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    PaymentWriteService.Payment record(@PathVariable long receivableId, @RequestBody Request request,
            @AuthenticationPrincipal UserDto actor) {
        if (receivableId <= 0) {
            throw ApiException.validation("receivableId", "Mã khoản phải thu phải là số nguyên dương.");
        }
        if (request.amountVndExact() == null || !AMOUNT.matcher(request.amountVndExact()).matches()) {
            throw ApiException.validation("amountVndExact", "Tiền thu phải là chuỗi số nguyên dương, tối đa 18 chữ số.");
        }
        if (request.clientRequestId() == null || !REQUEST_ID.matcher(request.clientRequestId()).matches()) {
            throw ApiException.validation("clientRequestId", "Mã yêu cầu không hợp lệ.");
        }
        String note = request.note();
        if (note != null && note.codePointCount(0, note.length()) > 1000) {
            throw ApiException.validation("note", "Ghi chú tối đa 1.000 ký tự.");
        }
        return service.record(receivableId, new BigDecimal(request.amountVndExact()),
                request.clientRequestId(), note, actor.id());
    }

    record Request(String amountVndExact, String clientRequestId, String note) { }
}
