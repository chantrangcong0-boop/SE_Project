package com.example.backend.apartment;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.example.backend.common.ApiException;

@RestController
@RequestMapping("/api/v1/apartments")
public class ApartmentController {
    private final ApartmentService apartments;

    public ApartmentController(ApartmentService apartments) {
        this.apartments = apartments;
    }

    @GetMapping
    public List<ApartmentDto> list(@RequestParam(name = "code", required = false) List<String> codes) {
        if (codes != null && codes.size() != 1) {
            throw ApiException.validation("code", "Chỉ truyền một mã căn hộ.");
        }
        return apartments.list(codes == null ? null : codes.getFirst());
    }

    @GetMapping("/{apartmentId}")
    public ApartmentDto get(@PathVariable String apartmentId) {
        return apartments.get(parseApartmentId(apartmentId));
    }

    @GetMapping("/{apartmentId}/residents")
    public List<ResidentDto> residents(@PathVariable String apartmentId) {
        return apartments.residents(parseApartmentId(apartmentId));
    }

    private long parseApartmentId(String value) {
        try {
            long id = Long.parseLong(value);
            if (id > 0) {
                return id;
            }
        } catch (NumberFormatException ignored) {
            // Return the contract's validation response below.
        }
        throw ApiException.validation("apartmentId", "ID căn hộ phải là số nguyên dương.");
    }
}
