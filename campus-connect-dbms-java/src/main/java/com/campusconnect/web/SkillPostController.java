package com.campusconnect.web;

import com.campusconnect.dao.SkillRequestDao;
import com.campusconnect.model.ActionViews.SkillPostView;
import com.campusconnect.model.Page;
import com.campusconnect.model.SkillPost;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.PostType;
import com.campusconnect.service.SkillPostService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/skill-posts")
public class SkillPostController {

    private final SkillPostService skillPostService;
    private final SkillRequestDao requestDao;

    public SkillPostController(SkillPostService skillPostService, SkillRequestDao requestDao) {
        this.skillPostService = skillPostService;
        this.requestDao = requestDao;
    }

    public record SkillPostPayload(
            @Min(1) int authorId,
            @Min(1) int categoryId,
            @NotBlank String postType,
            @NotBlank @Size(min = 3, max = 150) String title,
            @NotBlank @Size(min = 10) String description,
            @Size(max = 160) String availability,
            String status,
            Set<Integer> skillIds
    ) {}

    public record StatusPayload(@Min(1) int actingAsId, @NotBlank String status) {}

    @GetMapping
    public Page<SkillPostView> search(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "0") int actingAsId) {
        Page<SkillPost> raw = skillPostService.search(q, page, size);
        Set<Integer> requestedPostIds = actingAsId > 0
                ? requestDao.findRequestedPostIdsByStudent(actingAsId)
                : Set.of();

        List<SkillPostView> views = raw.getItems().stream()
                .map(p -> toView(p, actingAsId, requestedPostIds.contains(p.getId())))
                .toList();
        return new Page<>(views, raw.getPage(), raw.getSize(), raw.getTotalItems());
    }

    @GetMapping("/{id}")
    public SkillPostView getOne(@PathVariable int id, @RequestParam(defaultValue = "0") int actingAsId) {
        SkillPost post = skillPostService.findById(id);
        boolean already = actingAsId > 0 && requestDao.existsByPostAndStudent(id, actingAsId);
        return toView(post, actingAsId, already);
    }

    @PostMapping
    public SkillPostView create(@Valid @RequestBody SkillPostPayload payload) {
        SkillPost post = new SkillPost(
                null,
                payload.authorId(),
                payload.categoryId(),
                PostType.fromDbValue(payload.postType()),
                payload.title(),
                payload.description(),
                payload.availability(),
                payload.status() != null ? PostStatus.fromDbValue(payload.status()) : PostStatus.OPEN,
                null,
                payload.skillIds()
        );
        SkillPost saved = skillPostService.create(post);
        return toView(saved, payload.authorId(), false);
    }

    @PutMapping("/{id}")
    public SkillPostView update(@PathVariable int id,
                                @RequestParam int actingAsId,
                                @Valid @RequestBody SkillPostPayload payload) {
        SkillPost post = new SkillPost(
                id,
                payload.authorId(),
                payload.categoryId(),
                PostType.fromDbValue(payload.postType()),
                payload.title(),
                payload.description(),
                payload.availability(),
                payload.status() != null ? PostStatus.fromDbValue(payload.status()) : PostStatus.OPEN,
                null,
                payload.skillIds()
        );
        SkillPost updated = skillPostService.update(id, actingAsId, post);
        return toView(updated, actingAsId, false);
    }

    @PatchMapping("/{id}/status")
    public SkillPostView updateStatus(@PathVariable int id, @Valid @RequestBody StatusPayload payload) {
        SkillPost updated = skillPostService.setStatus(id, payload.actingAsId(), PostStatus.fromDbValue(payload.status()));
        return toView(updated, payload.actingAsId(), false);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable int id, @RequestParam(defaultValue = "0") int actingAsId) {
        skillPostService.delete(id, actingAsId);
    }

    private SkillPostView toView(SkillPost p, int actingAsId, boolean alreadyRequested) {
        boolean isAuthor = actingAsId > 0 && p.getAuthorId() == actingAsId;
        boolean isOpen = p.isOpen();
        return new SkillPostView(
                p.getId(),
                p.getAuthorId(),
                p.getAuthorName(),
                p.getCategoryId(),
                p.getCategoryName(),
                p.getPostType().name(),
                p.getTitle(),
                p.getDescription(),
                p.getAvailability(),
                p.getStatus().name(),
                p.getCreatedAt(),
                p.getSkillIds(),
                p.getSkillNames(),
                alreadyRequested,
                actingAsId > 0 && !isAuthor && isOpen && !alreadyRequested,
                isAuthor,
                isAuthor && isOpen,
                isAuthor && !isOpen,
                isAuthor
        );
    }
}
