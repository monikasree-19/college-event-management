package com.college.eventmanagement.repository;

import com.college.eventmanagement.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CertificateRepository
        extends JpaRepository<Certificate, Integer> {

    Optional<Certificate> findByCertificateCode(String certificateCode);

    Optional<Certificate> findByRegistration_RegistrationId(Integer registrationId);
}