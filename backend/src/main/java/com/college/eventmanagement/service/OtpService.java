
package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.User;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class OtpService {

    private final EmailService emailService;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;

    private final SecureRandom secureRandom = new SecureRandom();

    public OtpService(
            EmailService emailService,
            UserService userService,
            PasswordEncoder passwordEncoder) {

        this.emailService = emailService;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
    }

    public void generateAndSendOtp(User user) {

        LocalDateTime now = LocalDateTime.now();

        if (user.getOtpSentAt() != null
                && user.getOtpSentAt().plusSeconds(60).isAfter(now)) {
            throw new RuntimeException(
                    "Please wait 60 seconds before requesting another OTP.");
        }

        String otp = String.format("%06d", secureRandom.nextInt(1000000));

        user.setVerificationOtp(passwordEncoder.encode(otp));
        user.setOtpExpiry(now.plusMinutes(5));
        user.setOtpSentAt(now);
        user.setOtpAttempts(0);

        userService.updateUser(user);

        emailService.sendOtpEmail(user.getEmail(), otp);
    }

    public void verifyOtp(User user, String enteredOtp) {

        if (user.isEmailVerified()) {
            throw new RuntimeException("Email is already verified.");
        }

        if (user.getVerificationOtp() == null
                || user.getOtpExpiry() == null
                || user.getOtpExpiry().isBefore(LocalDateTime.now())) {
            throw new RuntimeException(
                    "OTP has expired. Please request a new OTP.");
        }

        if (user.getOtpAttempts() >= 5) {
            throw new RuntimeException(
                    "Maximum OTP attempts reached. Please request a new OTP.");
        }

        user.setOtpAttempts(user.getOtpAttempts() + 1);

        if (!passwordEncoder.matches(
                enteredOtp, user.getVerificationOtp())) {

            userService.updateUser(user);

            throw new RuntimeException("Incorrect OTP. Please try again.");
        }

        user.setEmailVerified(true);
        user.setVerificationOtp(null);
        user.setOtpExpiry(null);
        user.setOtpSentAt(null);
        user.setOtpAttempts(0);

        userService.updateUser(user);
    }
}
