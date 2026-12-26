
package com.college.eventmanagement.repository;

import com.college.eventmanagement.entity.Registration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Integer> {

    List<Registration> findByUser_UserId(Integer userId);

    List<Registration> findByEvent_EventId(Integer eventId);

    boolean existsByUser_UserIdAndEvent_EventId(Integer userId, Integer eventId);

    long countByEvent_EventId(Integer eventId);

    Optional<Registration> findByQrToken(String qrToken);
}
