package com.example.backend.apartment;

import java.math.BigDecimal;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;
import com.example.backend.common.ApiException;
import com.example.backend.common.RowVersion;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/apartments")
public class ApartmentController {
    private final ApartmentService apartments;

    public ApartmentController(ApartmentService apartments) {
        this.apartments = apartments;
    }

    @GetMapping
    public List<ApartmentDto> list(@RequestParam MultiValueMap<String, String> query) {
        List<String> codes = query.get("code");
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

    @PostMapping
    public ResponseEntity<ApartmentDto> create(@RequestBody CreateApartment request) {
        ApartmentDto apartment = apartments.create(request.code(), request.areaM2());
        return ResponseEntity.created(URI.create("/api/v1/apartments/" + apartment.id())).body(apartment);
    }

    @PatchMapping("/{apartmentId}")
    public ApartmentDto update(@PathVariable String apartmentId, @RequestBody UpdateApartment request) {
        return apartments.update(parseApartmentId(apartmentId), request.areaM2(), RowVersion.required(request.version()));
    }

    @DeleteMapping("/{apartmentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String apartmentId) {
        apartments.delete(parseApartmentId(apartmentId));
    }

    public record CreateApartment(String code, BigDecimal areaM2) { }
    public record UpdateApartment(BigDecimal areaM2, JsonNode version) { }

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
