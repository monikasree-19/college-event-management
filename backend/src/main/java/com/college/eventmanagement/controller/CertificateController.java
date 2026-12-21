package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Certificate;
import com.college.eventmanagement.service.CertificateService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/certificates")
@CrossOrigin(origins = "http://localhost:5173")
public class CertificateController {

    private final CertificateService certificateService;

    public CertificateController(CertificateService certificateService) {
        this.certificateService = certificateService;
    }

    @PostMapping("/generate")
    public Certificate generateCertificate(
            @RequestBody Certificate certificate) {
        return certificateService.generateCertificate(certificate);
    }

    @GetMapping("/verify/{code}")
    public Certificate verifyCertificate(@PathVariable String code) {
        return certificateService.getCertificateByCode(code)
                .orElseThrow(() ->
                        new RuntimeException("Certificate not found"));
    }

    @GetMapping("/registration/{registrationId}")
    public Certificate getCertificate(
            @PathVariable Integer registrationId) {
        return certificateService
                .getCertificateByRegistration(registrationId)
                .orElseThrow(() ->
                        new RuntimeException("Certificate not found"));
    }
}