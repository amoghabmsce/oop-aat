package com.campusconnect.web;

import com.campusconnect.dao.TeamPostDao;
import com.campusconnect.model.ActionViews.TeamMemberView;
import com.campusconnect.model.ActionViews.TeamPostView;
import com.campusconnect.model.Page;
import com.campusconnect.model.TeamMember;
import com.campusconnect.model.TeamPost;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.TeamMemberStatus;
import com.campusconnect.service.TeamPostService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/teams")
public class TeamPostController {

    private final TeamPostService teamPostService;
    private final TeamPostDao teamPostDao;

    public TeamPostController(TeamPostService teamPostService, TeamPostDao teamPostDao) {
        this.teamPostService = teamPostService;
        this.teamPostDao = teamPostDao;
    }

    public record TeamPostPayload(
            @Min(1) int hostId,
            @NotBlank @Size(min = 3, max = 150) String title,
            @NotBlank @Size(min = 2, max = 150) String eventName,
            @NotNull LocalDate eventDate,
            @NotNull LocalDate applyBy,
            @Size(max = 160) String eventLocation,
            @NotBlank @Size(min = 10) String description,
            @Min(2) @Max(10) int teamSize,
            String status,
            Set<Integer> requiredSkillIds
    ) {}

    public record ApplyPayload(@Min(1) int studentId) {}
    public record ActingAsPayload(@Min(1) int actingAsId) {}
    public record StatusPayload(@Min(1) int actingAsId, @NotBlank String status) {}

    @GetMapping
    public Page<TeamPostView> search(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "0") int actingAsId) {
        Page<TeamPost> raw = teamPostService.search(q, page, size);
        Map<Integer, TeamMemberStatus> myStatuses = actingAsId > 0
                ? teamPostDao.findApplicationStatusesByStudent(actingAsId)
                : Map.of();

        List<TeamPostView> views = raw.getItems().stream()
                .map(t -> toView(t, actingAsId, myStatuses.get(t.getId())))
                .toList();
        return new Page<>(views, raw.getPage(), raw.getSize(), raw.getTotalItems());
    }

    @GetMapping("/{id}")
    public TeamPostView getOne(@PathVariable int id, @RequestParam(defaultValue = "0") int actingAsId) {
        TeamPost team = teamPostService.findById(id);
        TeamMemberStatus myStatus = actingAsId > 0
                ? teamPostDao.findMember(id, actingAsId).map(TeamMember::getStatus).orElse(null)
                : null;
        return toView(team, actingAsId, myStatus);
    }

    @PostMapping
    public TeamPostView create(@Valid @RequestBody TeamPostPayload payload) {
        TeamPost post = new TeamPost(
                null,
                payload.hostId(),
                payload.title(),
                payload.eventName(),
                payload.eventDate(),
                payload.applyBy(),
                payload.eventLocation(),
                payload.description(),
                payload.teamSize(),
                payload.status() != null ? PostStatus.fromDbValue(payload.status()) : PostStatus.OPEN,
                null,
                payload.requiredSkillIds()
        );
        return toView(teamPostService.create(post), payload.hostId(), null);
    }

    @PutMapping("/{id}")
    public TeamPostView update(@PathVariable int id,
                               @RequestParam int actingAsId,
                               @Valid @RequestBody TeamPostPayload payload) {
        TeamPost post = new TeamPost(
                id,
                payload.hostId(),
                payload.title(),
                payload.eventName(),
                payload.eventDate(),
                payload.applyBy(),
                payload.eventLocation(),
                payload.description(),
                payload.teamSize(),
                payload.status() != null ? PostStatus.fromDbValue(payload.status()) : PostStatus.OPEN,
                null,
                payload.requiredSkillIds()
        );
        return toView(teamPostService.update(id, actingAsId, post), actingAsId, null);
    }

    @PatchMapping("/{id}/status")
    public TeamPostView updateStatus(@PathVariable int id, @Valid @RequestBody StatusPayload payload) {
        TeamPost updated = teamPostService.setStatus(id, payload.actingAsId(), PostStatus.fromDbValue(payload.status()));
        return toView(updated, payload.actingAsId(), null);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable int id, @RequestParam(defaultValue = "0") int actingAsId) {
        teamPostService.delete(id, actingAsId);
    }

    @GetMapping("/{id}/members")
    public List<TeamMemberView> listMembers(@PathVariable int id, @RequestParam(defaultValue = "0") int actingAsId) {
        TeamPost team = teamPostService.findById(id);
        boolean isHost = actingAsId > 0 && team.getAuthorId() == actingAsId;
        boolean canAcceptMore = team.isOpen() && !team.isFull();

        return teamPostService.getMembers(id).stream()
                .map(m -> {
                    boolean isPending = m.getStatus() == TeamMemberStatus.PENDING;
                    boolean isSelf = actingAsId > 0 && m.getStudentId() == actingAsId;
                    return new TeamMemberView(
                            m.getTeamPostId(),
                            m.getStudentId(),
                            m.getStudentName(),
                            m.getDepartmentName(),
                            m.getStatus().name(),
                            m.getAppliedAt(),
                            isHost && isPending && canAcceptMore,
                            isHost && isPending,
                            isSelf && isPending
                    );
                })
                .toList();
    }

    @PostMapping("/{id}/apply")
    public TeamMember apply(@PathVariable int id, @Valid @RequestBody ApplyPayload payload) {
        return teamPostService.apply(id, payload.studentId());
    }

    @PostMapping("/{id}/members/{studentId}/admit")
    public void admit(@PathVariable int id, @PathVariable int studentId, @Valid @RequestBody ActingAsPayload payload) {
        teamPostService.admitMember(id, payload.actingAsId(), studentId);
    }

    @PostMapping("/{id}/members/{studentId}/decline")
    public void decline(@PathVariable int id, @PathVariable int studentId, @Valid @RequestBody ActingAsPayload payload) {
        teamPostService.declineMember(id, payload.actingAsId(), studentId);
    }

    @DeleteMapping("/{id}/members/{studentId}")
    public void withdraw(@PathVariable int id, @PathVariable int studentId, @RequestParam int actingAsId) {
        teamPostService.withdrawApplication(id, actingAsId, studentId);
    }

    private TeamPostView toView(TeamPost t, int actingAsId, TeamMemberStatus myStatus) {
        boolean isHost = actingAsId > 0 && t.getAuthorId() == actingAsId;
        boolean isOpen = t.isOpen();
        boolean full = t.isFull();
        return new TeamPostView(
                t.getId(),
                t.getAuthorId(),
                t.getHostName(),
                t.getTitle(),
                t.getEventName(),
                t.getEventDate(),
                t.getApplyBy(),
                t.getEventLocation(),
                t.getDescription(),
                t.getTeamSize(),
                t.getAdmittedCount(),
                t.getOccupiedSeats(),
                full,
                t.getStatus().name(),
                t.getCreatedAt(),
                t.getRequiredSkillIds(),
                t.getRequiredSkillNames(),
                myStatus != null ? myStatus.name() : null,
                actingAsId > 0 && !isHost && isOpen && !full && myStatus == null,
                actingAsId > 0 && myStatus == TeamMemberStatus.PENDING,
                isHost,
                isHost && isOpen,
                isHost && !isOpen,
                isHost
        );
    }
}
