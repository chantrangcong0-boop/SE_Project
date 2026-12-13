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

import com.example.backend.apartment.VehicleService.Vehicle;
import com.example.backend.auth.UserDto;

import tools.jackson.databind.JsonNode;

/** HT3.14: phương tiện theo căn hộ. */
@RestController
@RequestMapping("/api/v1")
public class VehicleController {

    private final VehicleService vehicles;

    public VehicleController(VehicleService vehicles) {
        this.vehicles = vehicles;
    }

    @GetMapping("/apartments/{apartmentId}/vehicles")
    public List<Vehicle> list(@PathVariable String apartmentId) {
        return vehicles.forApartment(ResidentController.parseId(apartmentId, "apartmentId"));
    }

    @PostMapping("/apartments/{apartmentId}/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public Vehicle register(@PathVariable String apartmentId, @RequestBody JsonNode body,
            @AuthenticationPrincipal UserDto actor) {
        return vehicles.register(ResidentController.parseId(apartmentId, "apartmentId"), body, actor.id());
    }

    @PostMapping("/vehicles/{vehicleId}/remove")
    public Vehicle remove(@PathVariable String vehicleId, @RequestBody JsonNode body) {
        return vehicles.remove(ResidentController.parseId(vehicleId, "vehicleId"), body);
    }
}
