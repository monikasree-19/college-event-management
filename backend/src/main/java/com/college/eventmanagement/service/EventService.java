
package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.repository.EventRepository;
import com.college.eventmanagement.repository.UserRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public EventService(
            EventRepository eventRepository,
            UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    private User getLoggedInUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found."));
    }

    private Event getEvent(Integer id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Event not found."));
    }

    private void checkOwnership(Event event, User user) {
        if (user.getRole() == User.Role.ADMIN) {
            return;
        }

        if (event.getCoordinator() == null
                || !event.getCoordinator().getUserId()
                .equals(user.getUserId())) {
            throw new AccessDeniedException(
                    "You are not allowed to manage this event.");
        }
    }

    public Event saveEvent(Event event, String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() == User.Role.COORDINATOR) {
            event.setCoordinator(user);
        } else if (user.getRole() == User.Role.ADMIN) {

            if (event.getCoordinator() != null
                    && event.getCoordinator().getUserId() != null) {

                User coordinator = userRepository.findById(
                        event.getCoordinator().getUserId()
                ).orElseThrow(() ->
                        new RuntimeException("Coordinator not found."));

                if (coordinator.getRole() != User.Role.COORDINATOR) {
                    throw new RuntimeException(
                            "Selected user is not a Coordinator.");
                }

                event.setCoordinator(coordinator);
            }
        } else {
            throw new AccessDeniedException(
                    "Students cannot create events.");
        }

        event.setEventId(null);
        event.setStatus(Event.Status.PENDING);

        return eventRepository.save(event);
    }

    public List<Event> getAllEvents(String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() == User.Role.STUDENT) {
            return eventRepository.findByStatus(Event.Status.APPROVED);
        }

        return eventRepository.findAll();
    }

    public Event getEventById(Integer id, String email) {

        User user = getLoggedInUser(email);
        Event event = getEvent(id);

        if (user.getRole() == User.Role.STUDENT
                && event.getStatus() != Event.Status.APPROVED) {
            throw new AccessDeniedException(
                    "This event is not available.");
        }

        if (user.getRole() == User.Role.COORDINATOR) {
            checkOwnership(event, user);
        }

        return event;
    }

    public List<Event> getEventsByStatus(
            Event.Status status, String email) {

        User user = getLoggedInUser(email);

        if (user.getRole() == User.Role.STUDENT
                && status != Event.Status.APPROVED) {
            throw new AccessDeniedException(
                    "Students can only view approved events.");
        }

        if (user.getRole() == User.Role.COORDINATOR) {
            return eventRepository.findByCoordinator_UserIdAndStatus(
                    user.getUserId(), status);
        }

        return eventRepository.findByStatus(status);
    }

    public List<Event> getEventsByCoordinator(
            String email, Integer requestedUserId) {

        User user = getLoggedInUser(email);

        if (user.getRole() == User.Role.ADMIN) {
            if (requestedUserId != null) {
                return eventRepository.findByCoordinator_UserId(
                        requestedUserId);
            }
            return eventRepository.findAll();
        }

        if (user.getRole() != User.Role.COORDINATOR) {
            throw new AccessDeniedException(
                    "Only Coordinators can view their events.");
        }

        return eventRepository.findByCoordinator_UserId(
                user.getUserId());
    }

    public Event updateEvent(
            Integer id, Event updatedEvent, String email) {

        User user = getLoggedInUser(email);
        Event existingEvent = getEvent(id);

        checkOwnership(existingEvent, user);

        existingEvent.setEventName(updatedEvent.getEventName());
        existingEvent.setDescription(updatedEvent.getDescription());
        existingEvent.setEventDate(updatedEvent.getEventDate());
        existingEvent.setEventTime(updatedEvent.getEventTime());
        existingEvent.setVenue(updatedEvent.getVenue());
        existingEvent.setCapacity(updatedEvent.getCapacity());

        // Only Admin can change the assigned Coordinator
        if (user.getRole() == User.Role.ADMIN
                && updatedEvent.getCoordinator() != null
                && updatedEvent.getCoordinator().getUserId() != null) {

            User coordinator = userRepository.findById(
                    updatedEvent.getCoordinator().getUserId()
            ).orElseThrow(() ->
                    new RuntimeException("Coordinator not found."));

            if (coordinator.getRole() != User.Role.COORDINATOR) {
                throw new RuntimeException(
                        "Selected user is not a Coordinator.");
            }

            existingEvent.setCoordinator(coordinator);
        }

        // Event status is deliberately preserved here
        return eventRepository.save(existingEvent);
    }

    public void deleteEvent(Integer id, String email) {

        User user = getLoggedInUser(email);
        Event event = getEvent(id);

        checkOwnership(event, user);

        eventRepository.delete(event);
    }

    public Event updateEventStatus(
            Integer eventId, Event.Status status) {

        Event event = getEvent(eventId);
        event.setStatus(status);

        return eventRepository.save(event);
    }
}
