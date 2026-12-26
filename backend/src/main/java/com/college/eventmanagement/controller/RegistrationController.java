
package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Registration;
import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.service.RegistrationService;
import com.college.eventmanagement.service.QrCodeService;
import com.college.eventmanagement.repository.RegistrationRepository;
import com.college.eventmanagement.repository.UserRepository;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/registrations")
public class RegistrationController {

    private final RegistrationService registrationService;
    private final QrCodeService qrCodeService;
    private final RegistrationRepository registrationRepository;
    private final UserRepository userRepository;

    public RegistrationController(
            RegistrationService registrationService,
            QrCodeService qrCodeService,
            RegistrationRepository registrationRepository,
            UserRepository userRepository) {

        this.registrationService = registrationService;
        this.qrCodeService = qrCodeService;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public Registration registerStudent(
            @RequestBody Registration registration,
            Authentication authentication) {

        return registrationService.registerStudent(
                registration, authentication.getName());
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<Registration> getAllRegistrations(
            Authentication authentication) {

        return registrationService.getAllRegistrations(
                authentication.getName());
    }

    @GetMapping("/student/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    public List<Registration> getByStudent(
            @PathVariable Integer userId,
            Authentication authentication) {

        return registrationService.getRegistrationsByUser(
                userId, authentication.getName());
    }

    @GetMapping("/event/{eventId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public List<Registration> getByEvent(
            @PathVariable Integer eventId,
            Authentication authentication) {

        return registrationService.getRegistrationsByEvent(
                eventId, authentication.getName());
    }

    @GetMapping("/event/{eventId}/count")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public long getRegistrationCount(
            @PathVariable Integer eventId,
            Authentication authentication) {

        return registrationService.getRegistrationCount(
                eventId, authentication.getName());
    }

    @GetMapping("/{registrationId}/qr")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public ResponseEntity<byte[]> downloadQr(
            @PathVariable Integer registrationId,
            Authentication authentication) {

        Registration registration = registrationRepository
                .findById(registrationId)
                .orElseThrow(() ->
                        new RuntimeException("Registration not found."));

        User loggedInUser = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new RuntimeException("User not found."));

        if (loggedInUser.getRole() == User.Role.STUDENT) {

            if (!registration.getUser().getUserId()
                    .equals(loggedInUser.getUserId())) {

                throw new AccessDeniedException(
                        "You can only download your own QR pass.");
            }

        } else if (loggedInUser.getRole() == User.Role.COORDINATOR) {

            if (registration.getEvent().getCoordinator() == null
                    || !registration.getEvent().getCoordinator()
                    .getUserId().equals(loggedInUser.getUserId())) {

                throw new AccessDeniedException(
                        "You can only access QR passes for your own events.");
            }
        }

        if (registration.getQrToken() == null
                || registration.getQrToken().isBlank()) {

            throw new RuntimeException("QR token not available.");
        }

        byte[] qrImage = qrCodeService.generateQrCode(
                registration.getQrToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=event-qr.png")
                .contentType(MediaType.IMAGE_PNG)
                .body(qrImage);
    }

    @DeleteMapping("/{registrationId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> cancelRegistration(
            @PathVariable Integer registrationId,
            Authentication authentication) {

        try {
            registrationService.cancelRegistration(
                    registrationId,
                    authentication.getName()
            );

            return ResponseEntity.ok(
                    Map.of("message",
                            "Registration cancelled successfully.")
            );

        } catch (AccessDeniedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
