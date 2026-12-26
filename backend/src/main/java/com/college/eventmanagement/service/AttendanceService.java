
package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Attendance;
import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.entity.Registration;
import com.college.eventmanagement.entity.User;

import com.college.eventmanagement.repository.AttendanceRepository;
import com.college.eventmanagement.repository.EventRepository;
import com.college.eventmanagement.repository.RegistrationRepository;
import com.college.eventmanagement.repository.UserRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final RegistrationRepository registrationRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            RegistrationRepository registrationRepository,
            UserRepository userRepository,
            EventRepository eventRepository) {

        this.attendanceRepository = attendanceRepository;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
    }

    private User getLoggedInUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found."));
    }

    private Event getEvent(Integer eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found."));
    }

    private void checkEventAccess(Event event, User user) {

        if (user.getRole() == User.Role.ADMIN) {
            return;
        }

        if (user.getRole() == User.Role.COORDINATOR
                && event.getCoordinator() != null
                && event.getCoordinator().getUserId()
                .equals(user.getUserId())) {
            return;
        }

        throw new AccessDeniedException(
                "You are not allowed to access this event's attendance."
        );
    }

    private void checkEventAccess(Registration registration, User user) {
        checkEventAccess(registration.getEvent(), user);
    }

    public Attendance scanQrCode(
            String qrToken,
            Integer eventId,
            String email) {

        if (qrToken == null || qrToken.trim().isEmpty()) {
            throw new RuntimeException("Invalid QR code.");
        }

        User user = getLoggedInUser(email);

        if (user.getRole() != User.Role.ADMIN
                && user.getRole() != User.Role.COORDINATOR) {
            throw new AccessDeniedException(
                    "Only Admins and Coordinators can scan QR codes."
            );
        }

        Registration registration = registrationRepository
                .findByQrToken(qrToken.trim())
                .orElseThrow(() -> new RuntimeException(
                        "Invalid QR code or registration not found."
                ));

        if (eventId != null
                && !eventId.equals(registration.getEvent().getEventId())) {
            throw new RuntimeException(
                    "This QR code does not belong to the selected event."
            );
        }

        checkEventAccess(registration, user);

        Attendance attendance = attendanceRepository
                .findByRegistration_RegistrationId(
                        registration.getRegistrationId()
                )
                .orElseGet(Attendance::new);

        if (attendance.getAttendanceStatus()
                == Attendance.AttendanceStatus.PRESENT) {
            throw new RuntimeException("Attendance is already marked.");
        }

        attendance.setRegistration(registration);
        attendance.setAttendanceStatus(
                Attendance.AttendanceStatus.PRESENT
        );
        attendance.setAttendanceTime(LocalDateTime.now());
        attendance.setMarkedBy(user);

        return attendanceRepository.save(attendance);
    }

    public Attendance getAttendanceByRegistration(
            Integer registrationId,
            String email) {

        User user = getLoggedInUser(email);

        Registration registration = registrationRepository
                .findById(registrationId)
                .orElseThrow(() -> new RuntimeException(
                        "Registration not found."
                ));

        if (user.getRole() == User.Role.STUDENT) {

            if (!registration.getUser().getUserId()
                    .equals(user.getUserId())) {
                throw new AccessDeniedException(
                        "You can only view your own attendance."
                );
            }

        } else {
            checkEventAccess(registration, user);
        }

        return attendanceRepository
                .findByRegistration_RegistrationId(registrationId)
                .orElseThrow(() -> new RuntimeException(
                        "Attendance not marked yet."
                ));
    }

    public List<Attendance> getAttendanceByEvent(
            Integer eventId,
            String email) {

        User user = getLoggedInUser(email);
        Event event = getEvent(eventId);

        checkEventAccess(event, user);

        return attendanceRepository
                .findByRegistration_Event_EventId(eventId);
    }

    public long getPresentCount() {
        return attendanceRepository.countByAttendanceStatus(
                Attendance.AttendanceStatus.PRESENT
        );
    }

    public long getAbsentCount() {
        return attendanceRepository.countByAttendanceStatus(
                Attendance.AttendanceStatus.ABSENT
        );
    }
}
