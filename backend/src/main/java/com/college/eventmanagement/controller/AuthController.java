
package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.service.OtpService;
import com.college.eventmanagement.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final OtpService otpService;

    public AuthController(
            UserService userService,
            OtpService otpService) {

        this.userService = userService;
        this.otpService = otpService;
    }

    // STUDENT REGISTRATION
    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody RegisterRequest request) {

        if (request.name() == null || request.name().isBlank()
                || request.email() == null || request.email().isBlank()
                || request.password() == null
                || request.password().length() < 6) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Please enter valid details. Password must have at least 6 characters."));
        }

        try {
            User user = new User();
            user.setName(request.name().trim());
            user.setEmail(request.email().trim().toLowerCase());
            user.setPassword(request.password());

            User savedUser = userService.registerStudent(user);

            otpService.generateAndSendOtp(savedUser);

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of("message",
                            "Registration successful. OTP sent to your email."));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage()));
        }
    }

    // RESEND OTP
    @PostMapping("/resend-otp")
    public ResponseEntity<?> resendOtp(
            @RequestBody EmailRequest request) {

        try {
            if (request.email() == null || request.email().isBlank()) {
                return ResponseEntity.badRequest().body(
                        Map.of("message", "Email is required."));
            }

            Optional<User> optionalUser =
                    userService.getUserByEmail(
                            request.email().trim().toLowerCase());

            if (optionalUser.isEmpty()
                    || optionalUser.get().isEmailVerified()) {

                return ResponseEntity.badRequest().body(
                        Map.of("message",
                                "Invalid account or email already verified."));
            }

            otpService.generateAndSendOtp(optionalUser.get());

            return ResponseEntity.ok(
                    Map.of("message", "A new OTP has been sent."));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage()));
        }
    }

    // VERIFY EMAIL OTP
    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(
            @RequestBody VerifyOtpRequest request) {

        try {
            if (request.email() == null || request.otp() == null) {
                return ResponseEntity.badRequest().body(
                        Map.of("message", "Email and OTP are required."));
            }

            Optional<User> optionalUser =
                    userService.getUserByEmail(
                            request.email().trim().toLowerCase());

            if (optionalUser.isEmpty()) {
                return ResponseEntity.badRequest().body(
                        Map.of("message", "Account not found."));
            }

            otpService.verifyOtp(
                    optionalUser.get(), request.otp());

            return ResponseEntity.ok(
                    Map.of("message",
                            "Email verified successfully. You can now log in."));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage()));
        }
    }

    // CURRENT AUTHENTICATED USER
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication required."));
        }

        Optional<User> optionalUser =
                userService.getUserByEmail(
                        authentication.getName().trim().toLowerCase());

        if (optionalUser.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "User account not found."));
        }

        User user = optionalUser.get();

        if (!user.isEmailVerified()) {
            throw new AccessDeniedException(
                    "Please verify your email before logging in.");
        }

        return ResponseEntity.ok(toResponse(user));
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name());
    }

    public record RegisterRequest(
            String name,
            String email,
            String password) {}

    public record EmailRequest(String email) {}

    public record VerifyOtpRequest(String email, String otp) {}

    public record AuthResponse(
            Integer userId,
            String name,
            String email,
            String role) {}
}
