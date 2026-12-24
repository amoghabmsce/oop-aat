package com.campusconnect.web;

import com.campusconnect.model.ActionViews.SkillRequestView;
import com.campusconnect.model.SkillRequest;
import com.campusconnect.model.enums.RequestStatus;
import com.campusconnect.service.SkillRequestService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/skill-requests")
public class SkillRequestController {

    private final SkillRequestService requestService;

    public SkillRequestController(SkillRequestService requestService) {
        this.requestService = requestService;
    }

    public record CreateRequestPayload(
            @Min(1) int postId,
            @Min(1) int fromStudentId,
            @Size(max = 500) String message
    ) {}

    public record StatusPayload(@Min(1) int actingAsId, @NotBlank String status) {}

    @GetMapping
    public List<SkillRequestView> list(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int actingAsId) {
        RequestStatus filter = (status != null && !status.isBlank())
                ? RequestStatus.fromDbValue(status)
                : null;
        return requestService.findAll(filter).stream()
                .map(r -> toView(r, actingAsId))
                .toList();
    }

    @PostMapping
    public SkillRequestView create(@Valid @RequestBody CreateRequestPayload payload) {
        SkillRequest saved = requestService.createRequest(
                payload.postId(), payload.fromStudentId(), payload.message());
        return toView(saved, payload.fromStudentId());
    }

    @PatchMapping("/{id}/status")
    public SkillRequestView updateStatus(@PathVariable int id, @Valid @RequestBody StatusPayload payload) {
        SkillRequest updated = requestService.updateStatus(
                id, payload.actingAsId(), RequestStatus.fromDbValue(payload.status()));
        return toView(updated, payload.actingAsId());
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable int id) {
        requestService.delete(id);
    }

    private SkillRequestView toView(SkillRequest r, int actingAsId) {
        boolean isPending = r.getStatus() == RequestStatus.PENDING;
        boolean isConfirmed = r.getStatus() == RequestStatus.CONFIRMED;
        boolean isAuthor = actingAsId > 0 && r.getPostAuthorId() == actingAsId;
        boolean isSender = actingAsId > 0 && r.getFromStudentId() == actingAsId;
        boolean postOpen = !"closed".equalsIgnoreCase(r.getPostStatus());

        return new SkillRequestView(
                r.getRequestId(),
                r.getPostId(),
                r.getPostTitle(),
                r.getPostStatus(),
                r.getPostAuthorId(),
                r.getPostAuthorName(),
                r.getFromStudentId(),
                r.getFromStudentName(),
                r.getMessage(),
                r.getStatus().name(),
                r.getCreatedAt(),
                r.isHasSession(),
                isPending && isAuthor && postOpen,
                isPending && isAuthor,
                isPending && isSender,
                isConfirmed && !r.isHasSession() && (isAuthor || isSender),
                isSender || isAuthor
        );
    }
}
