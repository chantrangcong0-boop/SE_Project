package com.example.backend.billing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import com.example.backend.common.ApiException;

final class FeeCalculation {
    @FunctionalInterface
    private interface CalculationStrategy {
        BigDecimal calculate(BigDecimal unitPrice, BigDecimal area);
    }

    private static final Map<String, CalculationStrategy> STRATEGIES = Map.of(
            "fixed", (unitPrice, area) -> unitPrice,
            "per_m2", FeeCalculation::calculateByArea);

    private FeeCalculation() { }

    static BigDecimal amount(String method, BigDecimal unitPrice, BigDecimal area) {
        if (unitPrice == null || unitPrice.signum() <= 0) {
            throw ApiException.validation("unitPriceVnd", "Đơn giá phải lớn hơn 0.");
        }
        CalculationStrategy strategy = method == null ? null : STRATEGIES.get(method);
        if (strategy == null) {
            throw ApiException.validation("calculationMethod", "Cách tính phí không hợp lệ.");
        }
        BigDecimal amount = strategy.calculate(unitPrice, area);
        if ("per_m2".equals(method)) {
            BigDecimal rounded = amount.setScale(0, RoundingMode.HALF_UP);
            if (rounded.signum() == 0) {
                throw ApiException.validation("amountVnd", "Số tiền sau làm tròn phải lớn hơn 0.");
            }
            return rounded;
        }
        try {
            return amount.setScale(0, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException ex) {
            throw ApiException.validation("amountVnd", "Phí cố định phải là số nguyên đồng.");
        }
    }

    private static BigDecimal calculateByArea(BigDecimal unitPrice, BigDecimal area) {
        if (area == null || area.signum() <= 0) {
            throw ApiException.validation("areaM2", "Diện tích tính phí phải lớn hơn 0.");
        }
        return area.multiply(unitPrice);
    }
}
