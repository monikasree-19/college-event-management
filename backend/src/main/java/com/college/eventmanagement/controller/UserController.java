
package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.service.OtpService;
import com.college.eventmanagement.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final OtpService otpService;

    public UserController(
            UserService userService,
            OtpService otpService) {
        this.userService = userService;
        this.otpService = otpService;
    }

    // Only Admin can create Coordinator accounts
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createUser(@RequestBody User user) {

        if (user.getName() == null || user.getName().isBlank()
                || user.getEmail() == null || user.getEmail().isBlank()
                || user.getPassword() == null
                || user.getPassword().length() < 6) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Enter valid details. Password must contain at least 6 characters.")
            );
        }

        try {
            // Never accept the role supplied by the frontend
            user.setRole(User.Role.COORDINATOR);
            user.setEmailVerified(false);

            User savedUser = userService.saveUser(user);

            otpService.generateAndSendOtp(savedUser);

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of("message",
                            "Coordinator account created. OTP sent to their email.")
            );

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        }
    }

    // Only Admin can view all users
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<User> getAllUsers() {
        return userService.getAllUsers();
    }

    // Only Admin can view an individual user
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getUserById(@PathVariable Integer id) {

        return userService.getUserById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "User not found.")));
    }
}
