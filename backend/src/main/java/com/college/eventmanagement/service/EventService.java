package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.repository.EventRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;

    public EventService(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    public Event saveEvent(Event event) {
        return eventRepository.save(event);
    }

    public List<Event> getAllEvents() {
        return eventRepository.findAll();
    }

    public Event getEventById(Integer id) {
        return eventRepository.findById(id).orElse(null);
    }

    public List<Event> getEventsByStatus(Event.Status status) {
        return eventRepository.findByStatus(status);
    }

    public List<Event> getEventsByCoordinator(Integer userId) {
        return eventRepository.findByCoordinator_UserId(userId);
    }

    public void deleteEvent(Integer id) {
        eventRepository.deleteById(id);
    }

    public Event updateEventStatus(Integer eventId, Event.Status status) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));

        event.setStatus(status);

        return eventRepository.save(event);
    }
}