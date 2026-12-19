package com.example.backend.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import com.example.backend.common.ApiException;
import org.junit.jupiter.api.Test;

class FeeCalculationTest {
    @Test
    void rejectsMissingAndUnknownCalculationMethods() {
        assertEquals("calculationMethod", assertThrows(ApiException.class,
                () -> FeeCalculation.amount(null, BigDecimal.ONE, null)).getField());
        assertEquals("calculationMethod", assertThrows(ApiException.class,
                () -> FeeCalculation.amount("unknown", BigDecimal.ONE, null)).getField());
    }

    @Test
    void fixedStrategyRejectsFractionalVnd() {
        assertEquals("amountVnd", assertThrows(ApiException.class,
                () -> FeeCalculation.amount("fixed", new BigDecimal("1.50"), null)).getField());
    }

    @Test
    void tc201FixedUsesConfiguredVndRegardlessOfArea() {
        assertEquals(new BigDecimal("120000"), FeeCalculation.amount("fixed", new BigDecimal("120000"), null));
        assertEquals(new BigDecimal("93000"), FeeCalculation.amount("fixed", new BigDecimal("93000"),
                new BigDecimal("70")));
        assertEquals("unitPriceVnd", assertThrows(ApiException.class,
                () -> FeeCalculation.amount("fixed", null, null)).getField());
        assertThrows(ApiException.class, () -> FeeCalculation.amount("fixed", BigDecimal.ZERO, null));
    }

    @Test
    void tc202AreaUsesConfiguredRateAndRequiresPositiveArea() {
        assertEquals(new BigDecimal("490000"), FeeCalculation.amount("per_m2", new BigDecimal("7000"),
                new BigDecimal("70.00")));
        assertEquals(new BigDecimal("250000"), FeeCalculation.amount("per_m2", new BigDecimal("4000"),
                new BigDecimal("62.50")));
        assertEquals("areaM2", assertThrows(ApiException.class,
                () -> FeeCalculation.amount("per_m2", BigDecimal.ONE, null)).getField());
        assertThrows(ApiException.class, () -> FeeCalculation.amount("per_m2", BigDecimal.ONE, BigDecimal.ZERO));
    }

    @Test
    void roundsAreaFeesHalfUpToWholeDong() {
        assertEquals(new BigDecimal("437563"), FeeCalculation.amount("per_m2",
                new BigDecimal("7001"), new BigDecimal("62.50")));
        assertEquals(new BigDecimal("62"), FeeCalculation.amount("per_m2", BigDecimal.ONE, new BigDecimal("62.49")));
        assertThrows(ApiException.class, () -> FeeCalculation.amount("per_m2", BigDecimal.ONE, new BigDecimal("0.01")));
    }

    @Test
    void checksStorageLimitAfterRounding() {
        var max = new BigDecimal("999999999999999999");
        assertEquals(max, FeeCalculation.quantityAmount(BigDecimal.ONE, new BigDecimal("999999999999999999.49")));
        assertEquals("amountVnd", assertThrows(ApiException.class,
                () -> FeeCalculation.quantityAmount(BigDecimal.ONE, new BigDecimal("999999999999999999.50")))
                .getField());
    }
}
