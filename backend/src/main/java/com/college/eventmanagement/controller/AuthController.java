package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(UserService userService,
                          PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
    }

    // Student registration
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {

        if (request.name() == null || request.name().isBlank()
                || request.email() == null || request.email().isBlank()
                || request.password() == null || request.password().length() < 6) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Please enter valid details. Password must have at least 6 characters."));
        }

        try {
            User user = new User();
            user.setName(request.name());
            user.setEmail(request.email());

            User savedUser = userService.registerStudent(userWithPassword(user, request.password()));

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(toResponse(savedUser));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // Login: fetch currently authenticated user using Basic credentials
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            @RequestHeader(value = "Authorization", required = false) String authorization) {

        if (authorization == null || !authorization.startsWith("Basic ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication required."));
        }

        try {
            String credentials = new String(
                    Base64.getDecoder().decode(authorization.substring(6)),
                    StandardCharsets.UTF_8
            );

            int separator = credentials.indexOf(':');

            if (separator < 0) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Invalid credentials."));
            }

            String email = credentials.substring(0, separator).trim();
            String password = credentials.substring(separator + 1);

            Optional<User> optionalUser = userService.getUserByEmail(email);

            if (optionalUser.isEmpty()
                    || !passwordEncoder.matches(password, optionalUser.get().getPassword())) {

                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Wrong email or password."));
            }

            return ResponseEntity.ok(toResponse(optionalUser.get()));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid authentication details."));
        }
    }

    private User userWithPassword(User user, String password) {
        user.setPassword(password);
        return user;
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name()
        );
    }

    public record RegisterRequest(
            String name,
            String email,
            String password
    ) {}

    public record AuthResponse(
            Integer userId,
            String name,
            String email,
            String role
    ) {}
}