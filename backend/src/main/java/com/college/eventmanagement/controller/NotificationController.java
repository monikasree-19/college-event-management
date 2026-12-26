
package com.college.eventmanagement.controller;

import com.college.eventmanagement.entity.Notification;
import com.college.eventmanagement.service.NotificationService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Notification sendNotification(
            @RequestBody Notification notification,
            Authentication authentication) {

        return notificationService.sendNotification(
                notification,
                authentication.getName()
        );
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public List<Notification> getUserNotifications(
            @PathVariable Integer userId,
            Authentication authentication) {

        return notificationService.getUserNotifications(
                userId,
                authentication.getName()
        );
    }

    @GetMapping("/user/{userId}/unread/count")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public long getUnreadCount(
            @PathVariable Integer userId,
            Authentication authentication) {

        return notificationService.getUnreadCount(
                userId,
                authentication.getName()
        );
    }

    @PutMapping("/{id}/read")
    @PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR', 'STUDENT')")
    public ResponseEntity<?> markAsRead(
            @PathVariable Integer id,
            Authentication authentication) {

        notificationService.markAsRead(
                id,
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of("message", "Notification marked as read.")
        );
    }
}
