
package com.college.eventmanagement;

import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.repository.UserRepository;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;

@SpringBootApplication
public class EventmanagementApplication {

    public static void main(String[] args) {
        SpringApplication.run(EventmanagementApplication.class, args);
    }

    @Bean
    CommandLineRunner createAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            org.springframework.core.env.Environment environment) {

        return args -> {

            String email = environment.getProperty(
                    "ADMIN_EMAIL", "").trim().toLowerCase();

            String password = environment.getProperty(
                    "ADMIN_PASSWORD", "");

            String name = environment.getProperty(
                    "ADMIN_NAME", "Administrator");

            if (email.isEmpty() || password.isEmpty()) {
                System.out.println(
                        "Admin setup skipped: credentials not configured.");
                return;
            }

            User configuredAdmin =
                    userRepository.findByEmail(email).orElse(null);

            if (configuredAdmin != null) {

                if (configuredAdmin.getRole() != User.Role.ADMIN) {
                    System.out.println(
                            "Admin setup stopped: configured email belongs to a non-admin account.");
                    return;
                }

                System.out.println(
                        "Admin account already exists: " + email);
                return;
            }

            List<User> admins = userRepository.findAll()
                    .stream()
                    .filter(user -> user.getRole() == User.Role.ADMIN)
                    .toList();

            if (admins.size() == 1) {

                User existingAdmin = admins.get(0);

                existingAdmin.setEmail(email);
                existingAdmin.setEmailVerified(false);
                existingAdmin.setVerificationOtp(null);
                existingAdmin.setOtpExpiry(null);
                existingAdmin.setOtpSentAt(null);
                existingAdmin.setOtpAttempts(0);

                userRepository.save(existingAdmin);

                System.out.println(
                        "Existing Admin email updated. OTP verification required.");
                return;
            }

            if (admins.size() > 1) {
                System.out.println(
                        "Admin email migration skipped: multiple Admin accounts exist.");
                return;
            }

            User admin = new User();
            admin.setName(name);
            admin.setEmail(email);
            admin.setPassword(passwordEncoder.encode(password));
            admin.setRole(User.Role.ADMIN);
            admin.setEmailVerified(false);
            admin.setCreatedAt(LocalDateTime.now());

            userRepository.save(admin);

            System.out.println(
                    "New Admin account created. Email verification required.");
        };
    }
}
