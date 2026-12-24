package com.campusconnect.web;

import com.campusconnect.model.ActionViews.SkillSessionView;
import com.campusconnect.model.SkillSession;
import com.campusconnect.model.enums.SessionStatus;
import com.campusconnect.service.SkillSessionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/sessions")
public class SkillSessionController {

    private final SkillSessionService sessionService;

    public SkillSessionController(SkillSessionService sessionService) {
        this.sessionService = sessionService;
    }

    public record CreateSessionPayload(
            @Min(1) int requestId,
            @Min(1) int actingAsId,
            @NotNull LocalDateTime startAt,
            @NotNull LocalDateTime endAt,
            @NotBlank @Size(min = 2, max = 160) String place
    ) {}

    public record StatusPayload(@Min(1) int actingAsId, @NotBlank String status) {}

    @GetMapping
    public List<SkillSessionView> list(@RequestParam(defaultValue = "0") int actingAsId) {
        return sessionService.findAll().stream()
                .map(s -> toView(s, actingAsId))
                .toList();
    }

    @PostMapping
    public SkillSessionView create(@Valid @RequestBody CreateSessionPayload payload) {
        SkillSession saved = sessionService.createSession(
                payload.requestId(), payload.actingAsId(), payload.startAt(), payload.endAt(), payload.place());
        return toView(saved, payload.actingAsId());
    }

    @PatchMapping("/{id}/status")
    public SkillSessionView updateStatus(@PathVariable int id, @Valid @RequestBody StatusPayload payload) {
        SkillSession updated = sessionService.updateStatus(
                id, payload.actingAsId(), SessionStatus.fromDbValue(payload.status()));
        return toView(updated, payload.actingAsId());
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable int id) {
        sessionService.delete(id);
    }

    private SkillSessionView toView(SkillSession s, int actingAsId) {
        boolean isScheduled = s.getStatus() == SessionStatus.SCHEDULED;
        boolean isParticipant = actingAsId > 0
                && (s.getPostAuthorId() == actingAsId || s.getFromStudentId() == actingAsId);
        return new SkillSessionView(
                s.getSessionId(),
                s.getRequestId(),
                s.getPostTitle(),
                s.getParticipantNames(),
                s.getPostAuthorId(),
                s.getFromStudentId(),
                s.getStartAt(),
                s.getEndAt(),
                s.getPlace(),
                s.getStatus().name(),
                isScheduled && isParticipant,
                isScheduled && isParticipant,
                isParticipant
        );
    }
}
