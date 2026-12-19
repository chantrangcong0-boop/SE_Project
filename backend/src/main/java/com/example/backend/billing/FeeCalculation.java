package com.example.backend.billing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import com.example.backend.common.ApiException;

final class FeeCalculation {
    private static final BigDecimal MAX_RECEIVABLE_VND = new BigDecimal("999999999999999999");

    @FunctionalInterface
    private interface CalculationStrategy {
        BigDecimal calculate(BigDecimal unitPrice, BigDecimal area);
    }

    private static final Map<String, CalculationStrategy> STRATEGIES = Map.of(
            "fixed", (unitPrice, area) -> unitPrice,
            "per_m2", FeeCalculation::calculateByArea);

    private FeeCalculation() { }

    /** HT3.12: per_unit (thu hộ theo chỉ số), per_motor và per_car (số xe đang gửi). */
    static boolean usesQuantity(String method) {
        return "per_unit".equals(method) || "per_motor".equals(method) || "per_car".equals(method);
    }

    static BigDecimal quantityAmount(BigDecimal unitPrice, BigDecimal quantity) {
        if (unitPrice == null || unitPrice.signum() <= 0) {
            throw ApiException.validation("unitPriceVnd", "Đơn giá phải lớn hơn 0.");
        }
        if (quantity == null || quantity.signum() <= 0) {
            throw ApiException.validation("quantity", "Số lượng tính phí phải lớn hơn 0.");
        }
        return roundedAmount(quantity.multiply(unitPrice));
    }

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
            return roundedAmount(amount);
        }
        try {
            return storedAmount(amount.setScale(0, RoundingMode.UNNECESSARY));
        } catch (ArithmeticException ex) {
            throw ApiException.validation("amountVnd", "Phí cố định phải là số nguyên đồng.");
        }
    }

    private static BigDecimal roundedAmount(BigDecimal amount) {
        BigDecimal rounded = amount.setScale(0, RoundingMode.HALF_UP);
        if (rounded.signum() == 0) {
            throw ApiException.validation("amountVnd", "Số tiền sau làm tròn phải lớn hơn 0.");
        }
        return storedAmount(rounded);
    }

    private static BigDecimal storedAmount(BigDecimal amount) {
        if (amount.compareTo(MAX_RECEIVABLE_VND) > 0) {
            throw ApiException.validation("amountVnd", "Số tiền của căn hộ vượt giới hạn 18 chữ số.");
        }
        return amount;
    }

    private static BigDecimal calculateByArea(BigDecimal unitPrice, BigDecimal area) {
        if (area == null || area.signum() <= 0) {
            throw ApiException.validation("areaM2", "Diện tích tính phí phải lớn hơn 0.");
        }
        return area.multiply(unitPrice);
    }
}
