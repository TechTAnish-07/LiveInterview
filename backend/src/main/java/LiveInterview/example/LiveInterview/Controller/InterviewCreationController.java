package LiveInterview.example.LiveInterview.Controller;

import LiveInterview.example.LiveInterview.DTO.InterviewCreateRequest;
import LiveInterview.example.LiveInterview.DTO.InterviewCreateResponse;
import LiveInterview.example.LiveInterview.DTO.InterviewJoinResponse;
import LiveInterview.example.LiveInterview.DTO.InterviewScheduleResponse;
import LiveInterview.example.LiveInterview.Service.InterviewCreationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/hr")
public class InterviewCreationController {
    private final InterviewCreationService interviewCreationService;
    @Autowired
    public InterviewCreationController(InterviewCreationService interviewCreationService) {
        this.interviewCreationService = interviewCreationService;
    }
    @PostMapping("/createInterview")
    public ResponseEntity<InterviewCreateResponse> createInterview(
            @RequestBody InterviewCreateRequest req,
            Authentication authentication
            ) {
        String userEmail = authentication.getName();
        InterviewCreateResponse response = interviewCreationService.createInterviewLink(req, userEmail);
        return ResponseEntity.ok(response);
    }
    @GetMapping("/schedule")
    public ResponseEntity<?> getSchedule(
            Principal principal,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        String hrEmail = principal.getName();
        if (page != null) {
            int pageIndex = Math.max(0, page);
            int pageSize = (size != null && size > 0 && size <= 100) ? size : 20;
            return ResponseEntity.ok(interviewCreationService.getInterviews(
                    hrEmail,
                    org.springframework.data.domain.PageRequest.of(pageIndex, pageSize)
            ));
        }
        return ResponseEntity.ok(interviewCreationService.getInterviews(hrEmail));
    }

    @PutMapping("/interview/{interviewId}/end")
    public ResponseEntity<?> endInterview(
            @PathVariable Long interviewId,
            Principal principal) {

        interviewCreationService.endInterview(interviewId, principal);
        return ResponseEntity.ok("Interview ended successfully");
    }

}

