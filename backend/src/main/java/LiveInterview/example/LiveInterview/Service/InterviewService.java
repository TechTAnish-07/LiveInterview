package LiveInterview.example.LiveInterview.Service;

import LiveInterview.example.LiveInterview.DTO.*;
import LiveInterview.example.LiveInterview.Entity.Interview;
import LiveInterview.example.LiveInterview.Entity.InterviewCode;
import LiveInterview.example.LiveInterview.Entity.InterviewQuestion;
import LiveInterview.example.LiveInterview.Entity.UserEntity;
import LiveInterview.example.LiveInterview.Repository.InterviewCodeRepository;
import LiveInterview.example.LiveInterview.Repository.InterviewQuestionRepository;
import LiveInterview.example.LiveInterview.Repository.InterviewRepository;
import LiveInterview.example.LiveInterview.Repository.UserRepo;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;


@Service
public class InterviewService {
    private final InterviewRepository interviewRepository;
    private final InterviewQuestionRepository questionRepo;
    private final InterviewCodeRepository codeRepo;
    private final UserRepo userRepo;
     @Autowired
     public InterviewService(InterviewRepository interviewRepository,  UserRepo userRepo,
                             InterviewQuestionRepository questionRepo,
                             InterviewCodeRepository codeRepo) {
         this.interviewRepository = interviewRepository;
         this.userRepo = userRepo;
         this.questionRepo = questionRepo;
         this.codeRepo = codeRepo;
     }
    private final Map<Long, String> liveQuestion = new ConcurrentHashMap<>();
    private final Map<Long, String> liveCode = new ConcurrentHashMap<>();
    private final Map<Long, String> liveLanguage = new ConcurrentHashMap<>();

    @Scheduled(fixedRate = 5000)
    public void autoSave() {
        liveQuestion.keySet().forEach(this::persistQuestion);
        liveCode.keySet().forEach(this::persistCode);
    }

    public void verifyHrInInterview(Principal principal, Long interviewId) {
        Interview interview = getInterview(interviewId);
        UserEntity user = getUser(principal);

        if (!interview.getHr().getId().equals(user.getId())) {
            throw new AccessDeniedException("Only HR can edit questions");
        }
    }

    public void updateLiveQuestion(
            Long interviewId,
            QuestionSyncMessage msg,
            Principal principal
    ) {
        liveQuestion.put(interviewId, msg.getQuestion());
    }

    public void updateLiveCode(
            Long interviewId,
            CodeSyncMessage msg,
            Principal principal
    ) {
        liveCode.put(interviewId, msg.getCode());
        if (msg.getLanguage() != null && !msg.getLanguage().isEmpty()) {
            liveLanguage.put(interviewId, msg.getLanguage());
        }
    }

    public InterviewStateResponse getInterviewState(Long interviewId) {
        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new IllegalArgumentException("Interview not found"));

        String question = questionRepo.findById(interviewId)
                .map(InterviewQuestion::getQuestionText)
                .orElse("");

        String code = codeRepo.findById(interviewId)
                .map(InterviewCode::getCode)
                .orElse("");

        String language = liveLanguage.getOrDefault(
                interviewId,
                codeRepo.findById(interviewId).map(InterviewCode::getLanguage).orElse("python")
        );

        return new InterviewStateResponse(
                question,
                code,
                language,
                interview.getStartTime(),
                interview.getEndTime(),
                interview.getStatus(),
                System.currentTimeMillis()
        );
    }

    public void verifyUserInInterview(Principal principal, Long interviewId) {

        if (principal == null) {
            throw new SecurityException("Unauthenticated access");
        }

        String email = principal.getName();

        UserEntity user = userRepo.findByEmail(email)
                .orElseThrow(() -> new SecurityException("User not found"));

        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new IllegalArgumentException("Interview not found"));


        boolean isHr = interview.getHr() != null
                && interview.getHr().getId().equals(user.getId());


        boolean isCandidate =
                interview.getCandidate() != null
                        && interview.getCandidate().getId().equals(user.getId());

        boolean isCandidateByEmail =
                interview.getCandidate() == null
                        && interview.getCandidateEmail() != null
                        && interview.getCandidateEmail().equalsIgnoreCase(user.getEmail());

        if (!isHr && !isCandidate && !isCandidateByEmail) {
            throw new SecurityException("User is not authorized for this interview");
        }
    }

    @Transactional
    public void persistQuestion(Long interviewId) {
        System.out.println("💾 Persisting question for interview " + interviewId);
        InterviewQuestion q = questionRepo
                .findById(interviewId)
                .orElse(new InterviewQuestion());
//        System.out.println("LiveQuestion map = " + liveQuestion);
//        System.out.println("InterviewId asked = " + interviewId);
        q.setInterviewId(interviewId);
        q.setQuestionText(liveQuestion.get(interviewId));

        System.out.println("database contain this question " + q.getQuestionText());
        q.setUpdatedAt(System.currentTimeMillis());

        questionRepo.save(q);
        liveQuestion.remove(interviewId);
    }

    @Transactional
    public void persistCode(Long interviewId) {
        InterviewCode c = codeRepo
                .findById(interviewId)
                .orElse(new InterviewCode());

        c.setInterviewId(interviewId);
        c.setCode(liveCode.get(interviewId));
        if (liveLanguage.containsKey(interviewId)) {
            c.setLanguage(liveLanguage.get(interviewId));
        }
        c.setUpdatedAt(System.currentTimeMillis());

        codeRepo.save(c);
    }
    @Transactional
    public void loadPersistedState(Long interviewId) {
        questionRepo.findById(interviewId).ifPresent(q ->
                liveQuestion.put(interviewId, q.getQuestionText())
        );

        codeRepo.findById(interviewId).ifPresent(c ->
                liveCode.put(interviewId, c.getCode())
        );
    }

    private Interview getInterview(Long id) {
        return interviewRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Interview not found"));
    }

    private UserEntity getUser(Principal principal) {
        return userRepo.findByEmail(principal.getName())
                .orElseThrow();
    }



    @Transactional
    public InterviewJoinResponse joinInterview(String meetingLink) {

        Interview interview = interviewRepository
                .findByMeetingLink(meetingLink)
                .orElseThrow(() ->
                        new RuntimeException("Invalid or expired interview link"));

        String email = SecurityContextHolder.getContext()
                .getAuthentication()
                .getName();

        UserEntity user = userRepo.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        LocalDateTime now = LocalDateTime.now();




        if (now.isAfter(interview.getEndTime())) {
            interview.setStatus(InterviewStatus.EXPIRED);
            interviewRepository.save(interview);
            throw new IllegalStateException("Interview has expired");
        }

        // 🔐 Authorization
        boolean isHr = interview.getHr().getId().equals(user.getId());

        boolean isCandidateAllowed =
                interview.getCandidateEmail().equalsIgnoreCase(user.getEmail());

        if (!isHr && !isCandidateAllowed) {
            throw new AccessDeniedException(
                    "This interview is not assigned to your email");
        }

        if (!isHr && interview.getCandidate() != null &&
                !interview.getCandidate().getId().equals(user.getId())) {

            throw new AccessDeniedException("Another candidate has already joined");
        }



        if (interview.getStatus() == InterviewStatus.SCHEDULED) {
            interview.setStatus(InterviewStatus.LIVE);
        }

        interviewRepository.save(interview);

        loadPersistedState(interview.getId());
        return new InterviewJoinResponse(
                true,
                interview.getId(),
                interview.getStatus(),
                interview.getStartTime(),
                interview.getEndTime()
        );
    }
    public List<ScheduleResponseDTO> getInterviewByCandidate(String candidateEmail) {
        return interviewRepository
                .findScheduleByCandidateEmail(candidateEmail, PageRequest.of(0, 100))
                .getContent();
    }

    public Page<ScheduleResponseDTO> getInterviewByCandidate(String candidateEmail, Pageable pageable) {
        return interviewRepository.findScheduleByCandidateEmail(candidateEmail, pageable);
    }
    public ScheduleResponseDTO mapToDTO(Interview interview) {
        return ScheduleResponseDTO.builder()
                .interviewId(interview.getId())
                .hrEmail(interview.getHr().getEmail())
                .candidateEmail(interview.getCandidateEmail())
                .startTime(interview.getStartTime())
                .endTime(interview.getEndTime())
                .status(interview.getStatus())
                .meetingLink(interview.getMeetingLink())
                .build();
    }
}
