package com.example.backend.billing;

import java.util.List;
import com.example.backend.billing.PaymentReadService.Balance;
import com.example.backend.billing.PaymentReadService.HistoryEntry;
import com.example.backend.billing.PaymentReadService.Receipt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
class PaymentReadController {
    private final PaymentReadService service;

    PaymentReadController(PaymentReadService service) {
        this.service = service;
    }

    @GetMapping("/receivables/balances")
    List<Balance> balances(@RequestParam Long periodId) {
        return service.balances(periodId);
    }

    @GetMapping("/receivables/{receivableId}/payments")
    List<HistoryEntry> history(@PathVariable Long receivableId) {
        return service.history(receivableId);
    }

    @GetMapping("/payments/{paymentId}/receipt")
    Receipt receipt(@PathVariable Long paymentId) {
        return service.receipt(paymentId);
    }
}
