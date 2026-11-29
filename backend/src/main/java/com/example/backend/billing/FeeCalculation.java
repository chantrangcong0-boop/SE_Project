package com.example.backend.billing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import com.example.backend.common.ApiException;

final class FeeCalculation {
    private FeeCalculation() { }

    static BigDecimal amount(String method, BigDecimal unitPrice, BigDecimal area) {
        if (unitPrice == null || unitPrice.signum() <= 0) {
            throw ApiException.validation("unitPriceVnd", "Đơn giá phải lớn hơn 0.");
        }
        BigDecimal amount = switch (method) {
            case "fixed" -> unitPrice;
            case "per_m2" -> {
                if (area == null || area.signum() <= 0) {
                    throw ApiException.validation("areaM2", "Diện tích tính phí phải lớn hơn 0.");
                }
                yield area.multiply(unitPrice);
            }
            case null, default -> throw ApiException.validation("calculationMethod", "Cách tính phí không hợp lệ.");
        };
        try {
            return amount.setScale(0, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException ex) {
            throw ApiException.validation("amountVnd", "Số tiền có phần lẻ VNĐ. Cần quy tắc làm tròn trước khi phát hành.");
        }
    }
}
