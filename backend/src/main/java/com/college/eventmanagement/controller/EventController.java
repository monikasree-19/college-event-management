
package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Event;
import com.college.eventmanagement.service.EventService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    // Admin and Coordinator can create events
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public Event createEvent(
            @RequestBody Event event,
            Authentication authentication) {

        return eventService.saveEvent(
                event, authentication.getName());
    }

    // Students see approved events; Admin and Coordinator see all
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public List<Event> getAllEvents(Authentication authentication) {

        return eventService.getAllEvents(authentication.getName());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public Event getEventById(
            @PathVariable Integer id,
            Authentication authentication) {

        return eventService.getEventById(
                id, authentication.getName());
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public List<Event> getMyEvents(
            @RequestParam(required = false) Integer userId,
            Authentication authentication) {

        return eventService.getEventsByCoordinator(
                authentication.getName(), userId);
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public List<Event> getEventsByStatus(
            @PathVariable Event.Status status,
            Authentication authentication) {

        return eventService.getEventsByStatus(
                status, authentication.getName());
    }

    // Update event details
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public Event updateEvent(
            @PathVariable Integer id,
            @RequestBody Event event,
            Authentication authentication) {

        return eventService.updateEvent(
                id, event, authentication.getName());
    }

    // Only Admin can approve or reject events
    @PutMapping("/{id}/status/{status}")
    @PreAuthorize("hasRole('ADMIN')")
    public Event updateEventStatus(
            @PathVariable Integer id,
            @PathVariable Event.Status status) {

        return eventService.updateEventStatus(id, status);
    }

    // Admin or the event's own Coordinator can delete it
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
    public String deleteEvent(
            @PathVariable Integer id,
            Authentication authentication) {

        eventService.deleteEvent(id, authentication.getName());

        return "Event deleted successfully";
    }
}
