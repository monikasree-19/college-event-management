package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Registration;
import com.college.eventmanagement.service.RegistrationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/registrations")
@CrossOrigin(origins = "http://localhost:5173")
public class RegistrationController {

    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @PostMapping
    public Registration registerStudent(@RequestBody Registration registration) {
        return registrationService.registerStudent(registration);
    }

    @GetMapping
    public List<Registration> getAllRegistrations() {
        return registrationService.getAllRegistrations();
    }

    @GetMapping("/student/{userId}")
    public List<Registration> getByStudent(@PathVariable Integer userId) {
        return registrationService.getRegistrationsByUser(userId);
    }

    @GetMapping("/event/{eventId}")
    public List<Registration> getByEvent(@PathVariable Integer eventId) {
        return registrationService.getRegistrationsByEvent(eventId);
    }

    @GetMapping("/event/{eventId}/count")
    public long getRegistrationCount(@PathVariable Integer eventId) {
        return registrationService.getRegistrationCount(eventId);
    }
}