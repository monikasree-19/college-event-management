package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.entity.Registration;

import com.college.eventmanagement.repository.EventRepository;
import com.college.eventmanagement.repository.UserRepository;
import com.college.eventmanagement.repository.RegistrationRepository;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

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

    public Registration registerStudent(Registration registration) {

        Integer userId = registration.getUser().getUserId();
        Integer eventId = registration.getEvent().getEventId();

        // Fetch actual student from database
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("Student not found"));

        // Fetch actual event from database
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new RuntimeException("Event not found"));

        // Allow registration only for approved events
        if (event.getStatus() != Event.Status.APPROVED) {
            throw new RuntimeException(
                    "Registration is allowed only for approved events."
            );
        }

        // Prevent duplicate registration
        if (registrationRepository
                .existsByUser_UserIdAndEvent_EventId(userId, eventId)) {

            throw new RuntimeException(
                    "Student already registered for this event."
            );
        }

        // Set actual database records
        registration.setUser(user);
        registration.setEvent(event);

        // Set registration date
        registration.setRegistrationDate(LocalDateTime.now());

        return registrationRepository.save(registration);
    }

    public List<Registration> getAllRegistrations() {
        return registrationRepository.findAll();
    }

    public List<Registration> getRegistrationsByUser(Integer userId) {
        return registrationRepository.findByUser_UserId(userId);
    }

    public List<Registration> getRegistrationsByEvent(Integer eventId) {
        return registrationRepository.findByEvent_EventId(eventId);
    }

    public long getRegistrationCount(Integer eventId) {
        return registrationRepository.countByEvent_EventId(eventId);
    }
}