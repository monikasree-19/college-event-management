
package com.college.eventmanagement.service;

import com.college.eventmanagement.entity.Notification;
import com.college.eventmanagement.entity.User;
import com.college.eventmanagement.repository.NotificationRepository;
import com.college.eventmanagement.repository.UserRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository) {

        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    private User getLoggedInUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found."));
    }

    private void checkUserAccess(Integer requestedUserId, User user) {

        if (user.getRole() == User.Role.ADMIN) {
            return;
        }

        if (user.getUserId().equals(requestedUserId)) {
            return;
        }

        throw new AccessDeniedException(
                "You can only access your own notifications."
        );
    }

    public Notification sendNotification(
            Notification notification, String email) {

        User sender = getLoggedInUser(email);

        if (sender.getRole() != User.Role.ADMIN) {
            throw new AccessDeniedException(
                    "Only Admins can send notifications."
            );
        }

        if (notification.getUser() == null
                || notification.getUser().getUserId() == null) {
            throw new RuntimeException("Notification recipient is required.");
        }

        User recipient = userRepository
                .findById(notification.getUser().getUserId())
                .orElseThrow(() ->
                        new RuntimeException("Recipient not found."));

        if (notification.getMessage() == null
                || notification.getMessage().isBlank()) {
            throw new RuntimeException("Notification message is required.");
        }

        notification.setUser(recipient);
        notification.setMessage(notification.getMessage().trim());
        notification.setCreatedAt(LocalDateTime.now());
        notification.setIsRead(false);

        return notificationRepository.save(notification);
    }

    public List<Notification> getUserNotifications(
            Integer userId, String email) {

        User user = getLoggedInUser(email);
        checkUserAccess(userId, user);

        return notificationRepository
                .findByUser_UserIdOrderByCreatedAtDesc(userId);
    }

    public long getUnreadCount(Integer userId, String email) {

        User user = getLoggedInUser(email);
        checkUserAccess(userId, user);

        return notificationRepository
                .countByUser_UserIdAndIsReadFalse(userId);
    }

    public void markAsRead(Integer notificationId, String email) {

        User user = getLoggedInUser(email);

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() ->
                        new RuntimeException("Notification not found."));

        if (user.getRole() != User.Role.ADMIN
                && !notification.getUser().getUserId()
                        .equals(user.getUserId())) {

            throw new AccessDeniedException(
                    "You can only update your own notifications."
            );
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);
    }
}
