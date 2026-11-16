package com.example.backend.apartment;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.example.backend.common.ApiException;

@Service
public class ApartmentService {
    private final ApartmentRepository apartments;
    private final ResidentRepository residents;

    public ApartmentService(ApartmentRepository apartments, ResidentRepository residents) {
        this.apartments = apartments;
        this.residents = residents;
    }

    public List<ApartmentDto> list(String code) {
        if (code == null) {
            return apartments.findAllByOrderByCodeAscIdAsc().stream().map(ApartmentDto::from).toList();
        }
        String normalized = code.strip();
        if (normalized.isEmpty()) {
            throw ApiException.validation("code", "Vui lòng nhập mã căn hộ.");
        }
        if (normalized.length() > 32) {
            throw ApiException.validation("code", "Mã căn hộ tối đa 32 ký tự sau khi bỏ khoảng trắng đầu/cuối.");
        }
        return apartments.findByCodeIgnoreCase(normalized).stream().map(ApartmentDto::from).toList();
    }

    public ApartmentDto get(long apartmentId) {
        return ApartmentDto.from(requireApartment(apartmentId));
    }

    public List<ResidentDto> residents(long apartmentId) {
        requireApartment(apartmentId);
        return residents.findAllByApartmentIdOrderByIdAsc(apartmentId).stream().map(ResidentDto::from).toList();
    }

    private Apartment requireApartment(long apartmentId) {
        return apartments.findById(apartmentId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ.", null));
    }
}
