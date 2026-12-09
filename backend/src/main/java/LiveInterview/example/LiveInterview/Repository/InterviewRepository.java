package LiveInterview.example.LiveInterview.Repository;

import LiveInterview.example.LiveInterview.DTO.InterviewScheduleResponse;
import LiveInterview.example.LiveInterview.DTO.ScheduleResponseDTO;
import LiveInterview.example.LiveInterview.Entity.Interview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface InterviewRepository extends JpaRepository<Interview, Long> {

    Optional<Interview> findByMeetingLink(String meetingLink);
    @Modifying
    @Transactional
    @Query("""
     UPDATE Interview i
     SET i.status = InterviewStatus.EXPIRED
     WHERE i.endTime < :now
     AND i.status IN (InterviewStatus.SCHEDULED, InterviewStatus.LIVE)
      """)
    int expireOldInterviews(LocalDateTime now);

    @Query("SELECT i FROM Interview i WHERE i.candidateEmail = :candidateEmail")
    List<Interview> findByCandidate(@Param("candidateEmail") String candidateEmail);

    @Query("""
        SELECT new LiveInterview.example.LiveInterview.DTO.ScheduleResponseDTO(
            i.id,
            i.hr.email,
            i.candidateEmail,
            i.startTime,
            i.endTime,
            i.status,
            i.meetingLink
        )
        FROM Interview i
        WHERE i.candidateEmail = :candidateEmail
        ORDER BY i.startTime DESC
    """)
    Page<ScheduleResponseDTO> findScheduleByCandidateEmail(
            @Param("candidateEmail") String candidateEmail,
            Pageable pageable
    );

    @Query("""
        SELECT new LiveInterview.example.LiveInterview.DTO.InterviewScheduleResponse(
            i.id,
            i.candidateEmail,
            i.startTime,
            i.endTime,
            i.meetingLink,
            i.status
        )
        FROM Interview i
        WHERE i.hr.email = :hrEmail
        ORDER BY i.startTime DESC
    """)
    Page<InterviewScheduleResponse> findScheduleByHrEmail(
            @Param("hrEmail") String hrEmail,
            Pageable pageable
    );

    long countByStatus(LiveInterview.example.LiveInterview.DTO.InterviewStatus status);
}

