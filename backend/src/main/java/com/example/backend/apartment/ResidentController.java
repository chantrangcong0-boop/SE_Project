package com.example.backend.apartment;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.auth.UserDto;
import com.example.backend.common.ApiException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1")
public class ResidentController {

    private final ResidentService residents;

    public ResidentController(ResidentService residents) {
        this.residents = residents;
    }

    @PostMapping("/apartments/{apartmentId}/residents")
    @ResponseStatus(HttpStatus.CREATED)
    public ResidentDto create(
            @PathVariable String apartmentId,
            @RequestBody JsonNode body,
            @AuthenticationPrincipal UserDto actor) {

        return residents.create(
                parseId(apartmentId, "apartmentId"), body, actor.id());
    }

    @PatchMapping("/residents/{residentId}")
    public ResidentDto update(
            @PathVariable String residentId,
            @RequestBody JsonNode body,
            @AuthenticationPrincipal UserDto actor) {

        return residents.update(
                parseId(residentId, "residentId"), body, actor.id());
    }

    @PostMapping("/residents/{residentId}/move-out")
    public ResidentDto moveOut(
            @PathVariable String residentId,
            @RequestBody JsonNode body,
            @AuthenticationPrincipal UserDto actor) {

        return residents.moveOut(
                parseId(residentId, "residentId"), body, actor.id());
    }

    static long parseId(String value, String field) {
        try {
            long id = Long.parseLong(value);

            if (id > 0) {
                return id;
            }
        } catch (NumberFormatException ignored) {
            // Return validation response below.
        }

        throw ApiException.validation(
                field, "ID phải là số nguyên dương.");
    }
}