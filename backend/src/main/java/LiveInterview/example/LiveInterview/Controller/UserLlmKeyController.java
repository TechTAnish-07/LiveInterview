package LiveInterview.example.LiveInterview.Controller;

import LiveInterview.example.LiveInterview.Entity.UserEntity;
import LiveInterview.example.LiveInterview.Repository.UserRepo;
import LiveInterview.example.LiveInterview.Service.LlmKeyEncryptionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/user/llm-key")
public class UserLlmKeyController {

    private final UserRepo userRepo;
    private final LlmKeyEncryptionService encryptionService;

    public UserLlmKeyController(UserRepo userRepo, LlmKeyEncryptionService encryptionService) {
        this.userRepo = userRepo;
        this.encryptionService = encryptionService;
    }

    @GetMapping
    public ResponseEntity<?> getLlmKeyStatus(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "User not authenticated"));
        }

        UserEntity user = userRepo.findByEmail(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        String plainKey = encryptionService.decrypt(user.getEncryptedLlmApiKey());
        boolean hasKey = plainKey != null && !plainKey.isBlank();

        return ResponseEntity.ok(Map.of(
                "hasKey", hasKey,
                "maskedKey", hasKey ? encryptionService.mask(plainKey) : ""
        ));
    }

    @PutMapping
    public ResponseEntity<?> saveLlmKey(
            @RequestBody(required = false) Map<String, String> body,
            Principal principal
    ) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "User not authenticated"));
        }

        String rawKey = body != null ? body.get("apiKey") : null;
        if (rawKey == null || rawKey.trim().length() < 10) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Please provide a valid API key (at least 10 characters)."));
        }

        UserEntity user = userRepo.findByEmail(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        String trimmed = rawKey.trim();
        user.setEncryptedLlmApiKey(encryptionService.encrypt(trimmed));
        userRepo.save(user);

        return ResponseEntity.ok(Map.of(
                "hasKey", true,
                "maskedKey", encryptionService.mask(trimmed),
                "message", "API key saved securely to your account."
        ));
    }

    @DeleteMapping
    public ResponseEntity<?> deleteLlmKey(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "User not authenticated"));
        }

        UserEntity user = userRepo.findByEmail(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        user.setEncryptedLlmApiKey(null);
        userRepo.save(user);

        return ResponseEntity.ok(Map.of(
                "hasKey", false,
                "maskedKey", "",
                "message", "API key removed from your account."
        ));
    }
}
