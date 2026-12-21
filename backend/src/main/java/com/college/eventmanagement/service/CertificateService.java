package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Certificate;
import com.college.eventmanagement.repository.CertificateRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class CertificateService {

    private final CertificateRepository certificateRepository;

    public CertificateService(CertificateRepository certificateRepository) {
        this.certificateRepository = certificateRepository;
    }

    public Certificate generateCertificate(Certificate certificate) {

        certificate.setCertificateCode(
                "CERT-" + UUID.randomUUID().toString().substring(0, 8)
        );

        certificate.setIssuedAt(LocalDateTime.now());

        return certificateRepository.save(certificate);
    }

    public Optional<Certificate> getCertificateByCode(String code) {
        return certificateRepository.findByCertificateCode(code);
    }

    public Optional<Certificate> getCertificateByRegistration(Integer registrationId) {
        return certificateRepository
                .findByRegistration_RegistrationId(registrationId);
    }
}