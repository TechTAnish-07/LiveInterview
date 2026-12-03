package LiveInterview.example.LiveInterview.Controller;

import LiveInterview.example.LiveInterview.DTO.InterviewJoinResponse;
import LiveInterview.example.LiveInterview.DTO.ScheduleResponseDTO;
import LiveInterview.example.LiveInterview.Entity.Interview;
import LiveInterview.example.LiveInterview.Service.InterviewService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;


@RestController
@RequestMapping("/api/interview")
public class InterviewController {
   private final InterviewService interviewService;

   public InterviewController(InterviewService interviewService
                              ) {
        this.interviewService = interviewService;

   }
    @GetMapping("/join/{meetingLink}")
    public ResponseEntity<?> joinInterview(
            @PathVariable String meetingLink,
            Principal principal
    ) {
        try {
          //  System.out.println("Meeting link received = [" + meetingLink + "]");
            String normalized = meetingLink
                    .replace("{", "")
                    .replace("}", "")
                    .trim();
            InterviewJoinResponse response =
                    interviewService.joinInterview(normalized);
            boolean allowed = response.isAllowed();
            if (!allowed) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.ok(response);

        } catch (IllegalStateException ex) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "message", ex.getMessage(),
                            "status", 400
                    )
            );
        }
    }
    @GetMapping("/candidate/my-interviews")
    public ResponseEntity<?> getMyInterviews(
            Principal principal,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        String email = principal.getName();

        if (page != null) {
            int pageIndex = Math.max(0, page);
            int pageSize = (size != null && size > 0 && size <= 100) ? size : 20;
            return ResponseEntity.ok(interviewService.getInterviewByCandidate(
                    email,
                    org.springframework.data.domain.PageRequest.of(pageIndex, pageSize)
            ));
        }

        List<ScheduleResponseDTO> interviews =
                interviewService.getInterviewByCandidate(email);

        if (interviews.isEmpty()) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(interviews);
    }


}
