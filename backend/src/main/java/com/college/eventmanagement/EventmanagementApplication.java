
package com.college.eventmanagement;

import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.repository.UserRepository;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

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

            String email = environment.getProperty("ADMIN_EMAIL", "").trim().toLowerCase();
            String password = environment.getProperty("ADMIN_PASSWORD", "");
            String name = environment.getProperty("ADMIN_NAME", "Administrator");

            if (email.isEmpty() || password.isEmpty()) {
                System.out.println("Admin setup skipped: credentials not configured.");
                return;
            }

            if (userRepository.existsByEmail(email)) {
                System.out.println("Admin account already exists: " + email);
                return;
            }

            User admin = new User();
            admin.setName(name);
            admin.setEmail(email);
            admin.setPassword(passwordEncoder.encode(password));
            admin.setRole(User.Role.ADMIN);
            admin.setCreatedAt(LocalDateTime.now());

            userRepository.save(admin);

            System.out.println("Admin account created successfully!");
        };
    }
}
