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
        if (!"CASH".equals(request.paymentMethod()) && !"TRANSFER".equals(request.paymentMethod())) {
            throw ApiException.validation("paymentMethod", "Chọn tiền mặt hoặc chuyển khoản.");
        }
        String note = request.note();
        if (note != null && note.codePointCount(0, note.length()) > 1000) {
            throw ApiException.validation("note", "Ghi chú tối đa 1.000 ký tự.");
        }
        return service.record(receivableId, new BigDecimal(request.amountVndExact()),
                request.clientRequestId(), request.paymentMethod(), note, actor.id());
    }

    @PostMapping(path = "/api/v1/payments/{paymentId}/void", consumes = MediaType.APPLICATION_JSON_VALUE)
    PaymentWriteService.VoidedPayment voidPayment(@PathVariable long paymentId, @RequestBody VoidRequest request,
            @AuthenticationPrincipal UserDto actor) {
        if (paymentId <= 0) {
            throw ApiException.validation("paymentId", "Mã lần thu phải là số nguyên dương.");
        }
        String reason = request.reason() == null ? "" : stripSpaces(request.reason());
        if (reason.isEmpty() || reason.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 65535) {
            throw ApiException.validation("reason", "Cần lý do hủy, tối đa 65.535 byte UTF-8.");
        }
        return service.voidPayment(paymentId, reason, actor.id());
    }

    // String.strip() keeps no-break spaces; the web form's trim() does not, so a reason made of them would pass here.
    private static String stripSpaces(String value) {
        int start = 0;
        int end = value.length();
        while (start < end && isSpace(value.codePointAt(start))) {
            start += Character.charCount(value.codePointAt(start));
        }
        while (start < end && isSpace(value.codePointBefore(end))) {
            end -= Character.charCount(value.codePointBefore(end));
        }
        return value.substring(start, end);
    }

    private static boolean isSpace(int codePoint) {
        return Character.isWhitespace(codePoint) || Character.isSpaceChar(codePoint) || codePoint == 0xfeff;
    }

    record VoidRequest(String reason) { }
    record Request(String amountVndExact, String clientRequestId, String paymentMethod, String note) { }
}
