package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.service.EventService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/events")
@CrossOrigin(origins = "http://localhost:5173")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @PostMapping
    public Event createEvent(@RequestBody Event event) {
        return eventService.saveEvent(event);
    }

    @GetMapping
    public List<Event> getAllEvents() {
        return eventService.getAllEvents();
    }

    @GetMapping("/{id}")
    public Event getEventById(@PathVariable Integer id) {
        return eventService.getEventById(id);
    }

    @GetMapping("/my")
    public List<Event> getMyEvents(@RequestParam Integer userId) {
        return eventService.getEventsByCoordinator(userId);
    }

    @GetMapping("/status/{status}")
    public List<Event> getEventsByStatus(@PathVariable Event.Status status) {
        return eventService.getEventsByStatus(status);
    }

    @PutMapping("/{id}/status/{status}")
    public Event updateEventStatus(
            @PathVariable Integer id,
            @PathVariable Event.Status status) {
        return eventService.updateEventStatus(id, status);
    }

    @DeleteMapping("/{id}")
    public String deleteEvent(@PathVariable Integer id) {
        eventService.deleteEvent(id);
        return "Event deleted successfully";
    }
}