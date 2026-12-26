
package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Attendance;
import com.college.eventmanagement.entity.Certificate;
import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.entity.Registration;
import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.repository.AttendanceRepository;
import com.college.eventmanagement.repository.CertificateRepository;
import com.college.eventmanagement.repository.EventRepository;
import com.college.eventmanagement.repository.RegistrationRepository;
import com.college.eventmanagement.repository.UserRepository;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CertificateService {

    private final CertificateRepository certificateRepository;
    private final RegistrationRepository registrationRepository;
    private final AttendanceRepository attendanceRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;

    public CertificateService(
            CertificateRepository certificateRepository,
            RegistrationRepository registrationRepository,
            AttendanceRepository attendanceRepository,
            UserRepository userRepository,
            EventRepository eventRepository) {

        this.certificateRepository = certificateRepository;
        this.registrationRepository = registrationRepository;
        this.attendanceRepository = attendanceRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
    }

    private User getLoggedInUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found."));
    }

    private Registration getRegistration(Integer registrationId) {
        return registrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException("Registration not found."));
    }

    private void checkAccess(Registration registration, User user) {

        if (user.getRole() == User.Role.ADMIN) {
            return;
        }

        if (user.getRole() == User.Role.COORDINATOR
                && registration.getEvent().getCoordinator() != null
                && registration.getEvent().getCoordinator()
                .getUserId().equals(user.getUserId())) {
            return;
        }

        if (user.getRole() == User.Role.STUDENT
                && registration.getUser().getUserId().equals(user.getUserId())) {
            return;
        }

        throw new AccessDeniedException(
                "You are not allowed to access this certificate.");
    }

    public Certificate generateCertificate(Integer registrationId, String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() != User.Role.ADMIN
                && user.getRole() != User.Role.COORDINATOR) {
            throw new AccessDeniedException(
                    "Only Admin or Coordinator can generate certificates.");
        }

        Registration registration = getRegistration(registrationId);
        checkAccess(registration, user);

        Attendance attendance = attendanceRepository
                .findByRegistration_RegistrationId(registrationId)
                .orElseThrow(() -> new RuntimeException("Attendance not found."));

        if (attendance.getAttendanceStatus()
                != Attendance.AttendanceStatus.PRESENT) {
            throw new RuntimeException(
                    "Certificate can only be generated for students who attended the event.");
        }

        return certificateRepository
                .findByRegistration_RegistrationId(registrationId)
                .orElseGet(() -> {
                    Certificate certificate = new Certificate();
                    certificate.setRegistration(registration);
                    certificate.setCertificateCode(
                            "EVT-" + UUID.randomUUID()
                                    .toString().substring(0, 8).toUpperCase());
                    certificate.setIssuedAt(LocalDateTime.now());

                    return certificateRepository.save(certificate);
                });
    }

    public List<Certificate> getCertificatesByEvent(
            Integer eventId, String email) {

        User user = getLoggedInUser(email);

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found."));

        if (user.getRole() == User.Role.COORDINATOR) {

            if (event.getCoordinator() == null
                    || !event.getCoordinator().getUserId()
                    .equals(user.getUserId())) {
                throw new AccessDeniedException(
                        "You are not allowed to view certificates for this event.");
            }

        } else if (user.getRole() != User.Role.ADMIN) {

            throw new AccessDeniedException(
                    "Only Admin or the event's Coordinator can view certificates.");
        }

        return certificateRepository.findAll()
                .stream()
                .filter(certificate ->
                        certificate.getRegistration() != null
                                && certificate.getRegistration().getEvent() != null
                                && certificate.getRegistration().getEvent()
                                .getEventId().equals(eventId))
                .collect(Collectors.toList());
    }

    public Certificate getCertificateByCode(String code) {
        return certificateRepository.findByCertificateCode(code)
                .orElseThrow(() -> new RuntimeException("Certificate not found."));
    }

    public Certificate getCertificateByRegistration(
            Integer registrationId, String email) {

        User user = getLoggedInUser(email);
        Registration registration = getRegistration(registrationId);

        checkAccess(registration, user);

        return certificateRepository
                .findByRegistration_RegistrationId(registrationId)
                .orElseThrow(() ->
                        new RuntimeException("Certificate not generated yet."));
    }

    public byte[] generateCertificatePdf(Integer registrationId, String email) {

        Certificate certificate =
                getCertificateByRegistration(registrationId, email);

        Registration registration = certificate.getRegistration();

        String studentName = registration.getUser().getName();
        String eventName = registration.getEvent().getEventName();
        String certificateCode = certificate.getCertificateCode();

        String issueDate = certificate.getIssuedAt() != null
                ? certificate.getIssuedAt().format(
                        DateTimeFormatter.ofPattern("dd MMMM yyyy"))
                : "N/A";

        try (PDDocument document = new PDDocument()) {

            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);

            try (PDPageContentStream content =
                         new PDPageContentStream(document, page)) {

                float pageWidth = page.getMediaBox().getWidth();

                content.setLineWidth(3);
                content.addRect(30, 30, pageWidth - 60,
                        page.getMediaBox().getHeight() - 60);
                content.stroke();

                content.setLineWidth(1);
                content.addRect(40, 40, pageWidth - 80,
                        page.getMediaBox().getHeight() - 80);
                content.stroke();

                writeText(content, "CERTIFICATE OF PARTICIPATION",
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                        25, 85, 690);

                writeText(content, "EVENTHUB",
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                        17, 85, 640);

                writeText(content, "This certificate is proudly presented to",
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA),
                        15, 85, 565);

                writeText(content, studentName,
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                        28, 85, 510);

                content.setLineWidth(1);
                content.moveTo(85, 495);
                content.lineTo(pageWidth - 85, 495);
                content.stroke();

                writeText(content, "for successfully participating in",
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA),
                        15, 85, 445);

                writeText(content, eventName,
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                        21, 85, 400);

                writeText(content,
                        "We appreciate your participation and contribution.",
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA),
                        13, 85, 345);

                writeText(content, "Date of Issue: " + issueDate,
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA),
                        12, 85, 245);

                writeText(content, "Certificate ID: " + certificateCode,
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA),
                        12, 85, 220);

                writeText(content, "EventHub Administration",
                        new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                        14, 85, 125);
            }

            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            document.save(outputStream);

            return outputStream.toByteArray();

        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to generate certificate PDF.", e);
        }
    }

    private void writeText(
            PDPageContentStream content,
            String text,
            PDType1Font font,
            int fontSize,
            float x,
            float y) throws IOException {

        String safeText = text == null ? ""
                : text.replaceAll("[^\\x20-\\x7E]", "?");

        content.beginText();
        content.setFont(font, fontSize);
        content.newLineAtOffset(x, y);
        content.showText(safeText);
        content.endText();
    }
}
