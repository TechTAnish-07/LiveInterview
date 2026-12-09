package LiveInterview.example.LiveInterview.DTO;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Duration;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class AiInterviewHistoryResponse {
    private Long sessionId;
    private String jobTitle;
    private String status;
    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
    private Long durationSeconds;
    private boolean hasFeedback;
    private LocalDateTime createdAt;

    public AiInterviewHistoryResponse(
            Long sessionId,
            String jobTitle,
            String jobRole,
            String status,
            LocalDateTime startedAt,
            LocalDateTime endedAt,
            boolean hasFeedback,
            LocalDateTime createdAt
    ) {
        this.sessionId = sessionId;
        this.jobTitle = (jobTitle != null && !jobTitle.isBlank())
                ? jobTitle
                : (jobRole != null && !jobRole.isBlank() ? jobRole : "Software Engineer");
        this.status = status;
        this.startedAt = startedAt;
        this.endedAt = endedAt;
        this.durationSeconds = (startedAt != null && endedAt != null)
                ? Duration.between(startedAt, endedAt).getSeconds()
                : null;
        this.hasFeedback = hasFeedback;
        this.createdAt = createdAt;
    }
}
