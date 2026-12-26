
package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.entity.Registration;
import com.college.eventmanagement.repository.EventRepository;
import com.college.eventmanagement.repository.UserRepository;
import com.college.eventmanagement.repository.RegistrationRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class RegistrationService {

    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public RegistrationService(
            RegistrationRepository registrationRepository,
            EventRepository eventRepository,
            UserRepository userRepository) {

        this.registrationRepository = registrationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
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
                "You are not allowed to access these registrations."
        );
    }

    public Registration registerStudent(
            Registration registration, String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() != User.Role.STUDENT) {
            throw new AccessDeniedException(
                    "Only Students can register for events."
            );
        }

        if (registration.getEvent() == null
                || registration.getEvent().getEventId() == null) {
            throw new RuntimeException("Event ID is required.");
        }

        Integer eventId = registration.getEvent().getEventId();
        Event event = getEvent(eventId);

        if (event.getStatus() != Event.Status.APPROVED) {
            throw new RuntimeException(
                    "Registration is allowed only for approved events."
            );
        }

        if (registrationRepository.existsByUser_UserIdAndEvent_EventId(
                user.getUserId(), eventId)) {
            throw new RuntimeException(
                    "Student already registered for this event."
            );
        }

        registration.setUser(user);
        registration.setEvent(event);
        registration.setRegistrationDate(LocalDateTime.now());
        registration.setQrToken("EVT-" + UUID.randomUUID());

        return registrationRepository.save(registration);
    }

    public List<Registration> getAllRegistrations(String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() != User.Role.ADMIN) {
            throw new AccessDeniedException(
                    "Only Admin can view all registrations."
            );
        }

        return registrationRepository.findAll();
    }

    public List<Registration> getRegistrationsByUser(
            Integer requestedUserId, String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() == User.Role.ADMIN) {
            return registrationRepository.findByUser_UserId(
                    requestedUserId
            );
        }

        if (user.getRole() != User.Role.STUDENT
                || !user.getUserId().equals(requestedUserId)) {
            throw new AccessDeniedException(
                    "You can only view your own registrations."
            );
        }

        return registrationRepository.findByUser_UserId(
                user.getUserId()
        );
    }

    public List<Registration> getRegistrationsByEvent(
            Integer eventId, String email) {

        User user = getLoggedInUser(email);
        Event event = getEvent(eventId);

        checkEventAccess(event, user);

        return registrationRepository.findByEvent_EventId(eventId);
    }

    public long getRegistrationCount(Integer eventId, String email) {

        User user = getLoggedInUser(email);
        Event event = getEvent(eventId);

        checkEventAccess(event, user);

        return registrationRepository.countByEvent_EventId(eventId);
    }

    // Students can cancel only their own registrations.
    public void cancelRegistration(
            Integer registrationId, String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() != User.Role.STUDENT) {
            throw new AccessDeniedException(
                    "Only students can cancel registrations."
            );
        }

        Registration registration = registrationRepository
                .findById(registrationId)
                .orElseThrow(() -> new RuntimeException(
                        "Registration not found."
                ));

        if (!registration.getUser().getUserId()
                .equals(user.getUserId())) {
            throw new AccessDeniedException(
                    "You can only cancel your own registrations."
            );
        }

        registrationRepository.delete(registration);
    }
}
