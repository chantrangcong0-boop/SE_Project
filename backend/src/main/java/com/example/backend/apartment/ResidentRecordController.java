package com.example.backend.apartment;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.apartment.ResidentEventLog.ResidentEvent;
import com.example.backend.apartment.ResidentRegistrationService.Registration;
import com.example.backend.auth.UserDto;
import com.example.backend.common.ApiException;

import tools.jackson.databind.JsonNode;

/** HT3.13: tạm trú, tạm vắng và lịch sử biến động nhân khẩu. */
@RestController
@RequestMapping("/api/v1")
public class ResidentRecordController {

    private final ResidentRegistrationService registrations;
    private final ResidentEventLog events;
    private final ApartmentRepository apartments;

    public ResidentRecordController(ResidentRegistrationService registrations,
            ResidentEventLog events, ApartmentRepository apartments) {
        this.registrations = registrations;
        this.events = events;
        this.apartments = apartments;
    }

    @GetMapping("/apartments/{apartmentId}/registrations")
    public List<Registration> registrations(@PathVariable String apartmentId) {
        return registrations.forApartment(ResidentController.parseId(apartmentId, "apartmentId"));
    }

    @PostMapping("/residents/{residentId}/registrations")
    @ResponseStatus(HttpStatus.CREATED)
    public Registration register(@PathVariable String residentId, @RequestBody JsonNode body,
            @AuthenticationPrincipal UserDto actor) {
        return registrations.create(ResidentController.parseId(residentId, "residentId"), body, actor.id());
    }

    @PostMapping("/registrations/{registrationId}/end")
    public Registration end(@PathVariable String registrationId, @RequestBody JsonNode body,
            @AuthenticationPrincipal UserDto actor) {
        return registrations.end(ResidentController.parseId(registrationId, "registrationId"), body, actor.id());
    }

    @PostMapping("/registrations/{registrationId}/cancel")
    public Registration cancel(@PathVariable String registrationId, @AuthenticationPrincipal UserDto actor) {
        return registrations.cancel(ResidentController.parseId(registrationId, "registrationId"), actor.id());
    }

    @GetMapping("/apartments/{apartmentId}/resident-events")
    public List<ResidentEvent> history(@PathVariable String apartmentId) {
        long id = ResidentController.parseId(apartmentId, "apartmentId");
        if (!apartments.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ.", null);
        }
        return events.forApartment(id);
    }
}
