
package com.example.backend;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@Profile("test")
@RequestMapping("/api/test")
public class ApartmentTestController {

    private final JdbcTemplate jdbcTemplate;

    public ApartmentTestController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/apartments")
    public List<Map<String, Object>> getApartments() {
        String sql = "SELECT id, code, area_m2 AS areaM2 FROM apartments ORDER BY code, id";
        return jdbcTemplate.queryForList(sql);
    }

    @GetMapping("/apartments/{id}")
    public List<Map<String, Object>> getApartmentById(@PathVariable Long id) {
        String sql = "SELECT id, code, area_m2 AS areaM2 FROM apartments WHERE id = ?";
        return jdbcTemplate.queryForList(sql, id);
    }
}
