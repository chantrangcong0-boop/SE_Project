package com.example.backend.statistics;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** HT3.15: thống kê tổng hợp, BQL và kế toán đều xem được. */
@RestController
public class StatisticsController {
    private final StatisticsService statistics;

    public StatisticsController(StatisticsService statistics) {
        this.statistics = statistics;
    }

    @GetMapping("/api/v1/statistics/overview")
    public StatisticsService.Overview overview() {
        return statistics.overview();
    }
}
