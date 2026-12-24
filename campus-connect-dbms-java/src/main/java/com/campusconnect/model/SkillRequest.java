package com.campusconnect.model;

import com.campusconnect.model.enums.RequestStatus;

import java.time.LocalDateTime;
import java.util.Objects;

/**
 * Represents a student's request to connect on a SkillPost.
 */
public class SkillRequest {

    private Integer requestId;
    private int postId;
    private int fromStudentId;
    private String message;
    private RequestStatus status;
    private LocalDateTime createdAt;

    // Optional display fields
    private String postTitle;
    private String postStatus;
    private String fromStudentName;
    private int postAuthorId;
    private String postAuthorName;
    private boolean hasSession;

    public SkillRequest() {
    }

    public SkillRequest(Integer requestId, int postId, int fromStudentId,
                        String message, RequestStatus status, LocalDateTime createdAt) {
        if (postId <= 0 || fromStudentId <= 0) {
            throw new IllegalArgumentException("postId and fromStudentId must be positive");
        }
        this.requestId = requestId;
        this.postId = postId;
        this.fromStudentId = fromStudentId;
        this.message = message != null ? message.trim() : "";
        this.status = Objects.requireNonNullElse(status, RequestStatus.PENDING);
        this.createdAt = createdAt != null ? createdAt : LocalDateTime.now();
    }

    public Integer getRequestId() {
        return requestId;
    }

    public void setRequestId(Integer requestId) {
        this.requestId = requestId;
    }

    public int getPostId() {
        return postId;
    }

    public void setPostId(int postId) {
        this.postId = postId;
    }

    public int getFromStudentId() {
        return fromStudentId;
    }

    public void setFromStudentId(int fromStudentId) {
        this.fromStudentId = fromStudentId;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public RequestStatus getStatus() {
        return status;
    }

    public void setStatus(RequestStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getPostTitle() {
        return postTitle;
    }

    public void setPostTitle(String postTitle) {
        this.postTitle = postTitle;
    }

    public String getFromStudentName() {
        return fromStudentName;
    }

    public void setFromStudentName(String fromStudentName) {
        this.fromStudentName = fromStudentName;
    }

    public int getPostAuthorId() {
        return postAuthorId;
    }

    public void setPostAuthorId(int postAuthorId) {
        this.postAuthorId = postAuthorId;
    }

    public String getPostAuthorName() {
        return postAuthorName;
    }

    public void setPostAuthorName(String postAuthorName) {
        this.postAuthorName = postAuthorName;
    }

    public String getPostStatus() {
        return postStatus;
    }

    public void setPostStatus(String postStatus) {
        this.postStatus = postStatus;
    }

    public boolean isHasSession() {
        return hasSession;
    }

    public void setHasSession(boolean hasSession) {
        this.hasSession = hasSession;
    }
}
