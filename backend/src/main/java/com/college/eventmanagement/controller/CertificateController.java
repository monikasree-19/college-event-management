
package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Certificate;
import com.college.eventmanagement.service.CertificateService;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/certificates")
public class CertificateController {

    private final CertificateService certificateService;

    public CertificateController(CertificateService certificateService) {
        this.certificateService = certificateService;
    }

    @PostMapping("/generate/{registrationId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public ResponseEntity<Certificate> generateCertificate(
            @PathVariable Integer registrationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                certificateService.generateCertificate(
                        registrationId, authentication.getName()));
    }

    // Restored endpoint used by Coordinator Dashboard.
    @GetMapping("/event/{eventId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public ResponseEntity<List<Certificate>> getCertificatesByEvent(
            @PathVariable Integer eventId,
            Authentication authentication) {

        return ResponseEntity.ok(
                certificateService.getCertificatesByEvent(
                        eventId, authentication.getName()));
    }

    @GetMapping("/verify/{code}")
    public ResponseEntity<Certificate> verifyCertificate(
            @PathVariable String code) {

        return ResponseEntity.ok(
                certificateService.getCertificateByCode(code));
    }

    @GetMapping("/registration/{registrationId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public ResponseEntity<Certificate> getCertificateByRegistration(
            @PathVariable Integer registrationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                certificateService.getCertificateByRegistration(
                        registrationId, authentication.getName()));
    }

    @GetMapping(
            value = "/registration/{registrationId}/pdf",
            produces = MediaType.APPLICATION_PDF_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public ResponseEntity<byte[]> downloadCertificatePdf(
            @PathVariable Integer registrationId,
            Authentication authentication) {

        byte[] pdf = certificateService.generateCertificatePdf(
                registrationId, authentication.getName());

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=EventHub-Certificate-"
                                + registrationId + ".pdf")
                .contentLength(pdf.length)
                .body(pdf);
    }
}
