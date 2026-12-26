
package com.college.eventmanagement.repository;

import com.college.eventmanagement.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventRepository extends JpaRepository<Event, Integer> {

    List<Event> findByStatus(Event.Status status);

    List<Event> findByEventNameContainingIgnoreCase(String eventName);

    List<Event> findByCoordinator_UserId(Integer userId);

    List<Event> findByCoordinator_UserIdAndStatus(
            Integer userId,
            Event.Status status
    );
}
