package com.campusconnect.model;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

/**
 * View DTOs that pair domain entities with server-computed valid-action flags
 * for the current "Acting as" student.
 */
public final class ActionViews {

    private ActionViews() {
    }

    public record SkillPostView(
            int id,
            int authorId,
            String authorName,
            int categoryId,
            String categoryName,
            String postType,
            String title,
            String description,
            String availability,
            String status,
            LocalDateTime createdAt,
            Set<Integer> skillIds,
            Set<String> skillNames,
            boolean alreadyRequested,
            boolean canRequest,
            boolean canEdit,
            boolean canClose,
            boolean canReopen,
            boolean canDelete
    ) {}

    public record SkillRequestView(
            int requestId,
            int postId,
            String postTitle,
            String postStatus,
            int postAuthorId,
            String postAuthorName,
            int fromStudentId,
            String fromStudentName,
            String message,
            String status,
            LocalDateTime createdAt,
            boolean hasSession,
            boolean canConfirm,
            boolean canDecline,
            boolean canCancel,
            boolean canSchedule,
            boolean canDelete
    ) {}

    public record SkillSessionView(
            int sessionId,
            int requestId,
            String postTitle,
            String participantNames,
            int postAuthorId,
            int fromStudentId,
            LocalDateTime startAt,
            LocalDateTime endAt,
            String place,
            String status,
            boolean canComplete,
            boolean canCancel,
            boolean canDelete
    ) {}

    public record TeamPostView(
            int id,
            int hostId,
            String hostName,
            String title,
            String eventName,
            LocalDate eventDate,
            LocalDate applyBy,
            String eventLocation,
            String description,
            int teamSize,
            int admittedCount,
            int occupiedSeats,
            boolean full,
            String status,
            LocalDateTime createdAt,
            Set<Integer> requiredSkillIds,
            Set<String> requiredSkillNames,
            String myApplicationStatus,
            boolean canApply,
            boolean canWithdraw,
            boolean canEdit,
            boolean canClose,
            boolean canReopen,
            boolean canDelete
    ) {}

    public record TeamMemberView(
            int teamPostId,
            int studentId,
            String studentName,
            String departmentName,
            String status,
            LocalDateTime appliedAt,
            boolean canAdmit,
            boolean canDecline,
            boolean canWithdraw
    ) {}
}
