
package com.college.eventmanagement.repository;

import com.college.eventmanagement.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AttendanceRepository
        extends JpaRepository<Attendance, Integer> {

    Optional<Attendance> findByRegistration_RegistrationId(
            Integer registrationId
    );

    long countByAttendanceStatus(
            Attendance.AttendanceStatus status
    );

    List<Attendance> findByRegistration_Event_EventId(
            Integer eventId
    );
}
