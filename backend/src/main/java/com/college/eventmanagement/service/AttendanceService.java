package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Attendance;
import com.college.eventmanagement.repository.AttendanceRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;

    public AttendanceService(AttendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    public Attendance markAttendance(Attendance attendance) {
        attendance.setAttendanceStatus(Attendance.AttendanceStatus.PRESENT);
        attendance.setAttendanceTime(LocalDateTime.now());

        return attendanceRepository.save(attendance);
    }

    public Optional<Attendance> getAttendanceByRegistration(Integer registrationId) {
        return attendanceRepository
                .findByRegistration_RegistrationId(registrationId);
    }

    public long getPresentCount() {
        return attendanceRepository.countByAttendanceStatus(
                Attendance.AttendanceStatus.PRESENT);
    }

    public long getAbsentCount() {
        return attendanceRepository.countByAttendanceStatus(
                Attendance.AttendanceStatus.ABSENT);
    }
}