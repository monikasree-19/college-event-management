package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Attendance;
import com.college.eventmanagement.service.AttendanceService;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "http://localhost:5173")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/mark")
    public Attendance markAttendance(@RequestBody Attendance attendance) {
        return attendanceService.markAttendance(attendance);
    }

    @GetMapping("/registration/{registrationId}")
    public Optional<Attendance> getAttendance(
            @PathVariable Integer registrationId) {
        return attendanceService.getAttendanceByRegistration(registrationId);
    }

    @GetMapping("/present/count")
    public long getPresentCount() {
        return attendanceService.getPresentCount();
    }

    @GetMapping("/absent/count")
    public long getAbsentCount() {
        return attendanceService.getAbsentCount();
    }
}
