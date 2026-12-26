
package com.college.eventmanagement.service;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class EmailService {

    private final RestClient restClient;
    private final String fromEmail;

    public EmailService(
            RestClient.Builder restClientBuilder,
            @Value("${resend.api.key}") String apiKey,
            @Value("${app.mail.from}") String fromEmail) {

        this.restClient = restClientBuilder
                .baseUrl("https://api.resend.com")
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .build();

        this.fromEmail = fromEmail;
    }

    public void sendOtpEmail(String recipient, String otp) {

        String body = "Hello,\n\n" +
                "Your EventHub email verification OTP is: " + otp + "\n\n" +
                "This OTP is valid for 5 minutes.\n\n" +
                "Do not share this OTP with anyone.\n\n" +
                "Thank you,\nEventHub Team";

        restClient.post()
                .uri("/emails")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "from", "EventHub <" + fromEmail + ">",
                        "to", recipient,
                        "subject", "EventHub - Email Verification OTP",
                        "text", body
                ))
                .retrieve()
                .toBodilessEntity();
    }
}
