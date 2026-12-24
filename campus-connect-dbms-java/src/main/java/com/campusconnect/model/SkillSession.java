package com.campusconnect.model;

import com.campusconnect.model.enums.SessionStatus;

import java.time.LocalDateTime;
import java.util.Objects;

/**
 * Represents a scheduled peer-learning session linked 1:1 to a confirmed SkillRequest.
 * Uses Java Time API ({@link LocalDateTime}).
 */
public class SkillSession {

    private Integer sessionId;
    private int requestId;
    private LocalDateTime startAt;
    private LocalDateTime endAt;
    private String place;
    private SessionStatus status;

    // Optional display fields
    private String postTitle;
    private String participantNames;
    private int postAuthorId;
    private int fromStudentId;

    public SkillSession() {
    }

    public SkillSession(Integer sessionId, int requestId, LocalDateTime startAt,
                        LocalDateTime endAt, String place, SessionStatus status) {
        if (requestId <= 0) {
            throw new IllegalArgumentException("requestId must be positive");
        }
        Objects.requireNonNull(startAt, "startAt is required");
        Objects.requireNonNull(endAt, "endAt is required");
        if (!endAt.isAfter(startAt)) {
            throw new IllegalArgumentException("endAt must be after startAt");
        }
        if (place == null || place.trim().length() < 2) {
            throw new IllegalArgumentException("place must be at least 2 characters");
        }
        this.sessionId = sessionId;
        this.requestId = requestId;
        this.startAt = startAt;
        this.endAt = endAt;
        this.place = place.trim();
        this.status = Objects.requireNonNullElse(status, SessionStatus.SCHEDULED);
    }

    public Integer getSessionId() {
        return sessionId;
    }

    public void setSessionId(Integer sessionId) {
        this.sessionId = sessionId;
    }

    public int getRequestId() {
        return requestId;
    }

    public void setRequestId(int requestId) {
        this.requestId = requestId;
    }

    public LocalDateTime getStartAt() {
        return startAt;
    }

    public void setStartAt(LocalDateTime startAt) {
        this.startAt = startAt;
    }

    public LocalDateTime getEndAt() {
        return endAt;
    }

    public void setEndAt(LocalDateTime endAt) {
        this.endAt = endAt;
    }

    public String getPlace() {
        return place;
    }

    public void setPlace(String place) {
        this.place = place;
    }

    public SessionStatus getStatus() {
        return status;
    }

    public void setStatus(SessionStatus status) {
        this.status = status;
    }

    public String getPostTitle() {
        return postTitle;
    }

    public void setPostTitle(String postTitle) {
        this.postTitle = postTitle;
    }

    public String getParticipantNames() {
        return participantNames;
    }

    public void setParticipantNames(String participantNames) {
        this.participantNames = participantNames;
    }

    public int getPostAuthorId() {
        return postAuthorId;
    }

    public void setPostAuthorId(int postAuthorId) {
        this.postAuthorId = postAuthorId;
    }

    public int getFromStudentId() {
        return fromStudentId;
    }

    public void setFromStudentId(int fromStudentId) {
        this.fromStudentId = fromStudentId;
    }
}
