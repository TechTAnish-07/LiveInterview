package LiveInterview.example.LiveInterview.Repository;

import LiveInterview.example.LiveInterview.DTO.AiInterviewHistoryResponse;
import LiveInterview.example.LiveInterview.Entity.AiInterviewSession;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AiInterviewSessionRepository extends JpaRepository<AiInterviewSession, Long> {
    List<AiInterviewSession> findByRoomName(String roomName);
    Optional<AiInterviewSession> findTopByRoomNameOrderByCreatedAtDesc(String roomName);
    Optional<AiInterviewSession> findByRoomNameAndUserId(String roomName, Long userId);
    Optional<AiInterviewSession> findTopByRoomNameAndUserIdOrderByCreatedAtDesc(String roomName, Long userId);
    List<AiInterviewSession> findByUserId(Long userId);
    List<AiInterviewSession> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("""
        SELECT new LiveInterview.example.LiveInterview.DTO.AiInterviewHistoryResponse(
            s.id,
            s.jobTitle,
            s.jobRole,
            s.status,
            s.startedAt,
            s.endedAt,
            CASE WHEN EXISTS (SELECT 1 FROM AiFeedback f WHERE f.sessionId = s.id) THEN true ELSE false END,
            s.createdAt
        )
        FROM AiInterviewSession s
        WHERE s.userId = :userId
        ORDER BY s.createdAt DESC
    """)
    Page<AiInterviewHistoryResponse> findHistoryByUserId(@Param("userId") Long userId, Pageable pageable);
}
