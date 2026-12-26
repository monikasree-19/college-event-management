
package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Attendance;
import com.college.eventmanagement.service.AttendanceService;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = {
        "http://localhost:5173",
        "https://college-event-management-lyart.vercel.app"
})
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    public record ScanRequest(String qrToken, Integer eventId) {}

    @PostMapping("/scan")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public ResponseEntity<?> scanQrCode(
            @RequestBody ScanRequest request,
            Authentication authentication) {

        try {
            Attendance attendance = attendanceService.scanQrCode(
                    request.qrToken(),
                    request.eventId(),
                    authentication.getName()
            );

            return ResponseEntity.ok(attendance);

        } catch (org.springframework.security.access.AccessDeniedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/registration/{registrationId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public ResponseEntity<?> getAttendanceByRegistration(
            @PathVariable Integer registrationId,
            Authentication authentication) {

        try {
            return ResponseEntity.ok(
                    attendanceService.getAttendanceByRegistration(
                            registrationId,
                            authentication.getName()
                    )
            );

        } catch (org.springframework.security.access.AccessDeniedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));

        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/event/{eventId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public ResponseEntity<?> getAttendanceByEvent(
            @PathVariable Integer eventId,
            Authentication authentication) {

        try {
            List<Attendance> attendance =
                    attendanceService.getAttendanceByEvent(
                            eventId,
                            authentication.getName()
                    );

            return ResponseEntity.ok(attendance);

        } catch (org.springframework.security.access.AccessDeniedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/present/count")
    @PreAuthorize("hasRole('ADMIN')")
    public long getPresentCount() {
        return attendanceService.getPresentCount();
    }

    @GetMapping("/absent/count")
    @PreAuthorize("hasRole('ADMIN')")
    public long getAbsentCount() {
        return attendanceService.getAbsentCount();
    }
}
