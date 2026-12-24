package com.campusconnect.model;

import com.campusconnect.model.enums.TeamMemberStatus;

import java.time.LocalDateTime;
import java.util.Objects;

/**
 * Represents a student's application or membership in a TeamPost.
 */
public class TeamMember {

    private int teamPostId;
    private int studentId;
    private TeamMemberStatus status;
    private LocalDateTime appliedAt;

    // Optional display field
    private String studentName;
    private String departmentName;

    public TeamMember() {
    }

    public TeamMember(int teamPostId, int studentId, TeamMemberStatus status, LocalDateTime appliedAt) {
        if (teamPostId <= 0 || studentId <= 0) {
            throw new IllegalArgumentException("teamPostId and studentId must be positive");
        }
        this.teamPostId = teamPostId;
        this.studentId = studentId;
        this.status = Objects.requireNonNullElse(status, TeamMemberStatus.PENDING);
        this.appliedAt = appliedAt != null ? appliedAt : LocalDateTime.now();
    }

    public int getTeamPostId() {
        return teamPostId;
    }

    public void setTeamPostId(int teamPostId) {
        this.teamPostId = teamPostId;
    }

    public int getStudentId() {
        return studentId;
    }

    public void setStudentId(int studentId) {
        this.studentId = studentId;
    }

    public TeamMemberStatus getStatus() {
        return status;
    }

    public void setStatus(TeamMemberStatus status) {
        this.status = status;
    }

    public LocalDateTime getAppliedAt() {
        return appliedAt;
    }

    public void setAppliedAt(LocalDateTime appliedAt) {
        this.appliedAt = appliedAt;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getDepartmentName() {
        return departmentName;
    }

    public void setDepartmentName(String departmentName) {
        this.departmentName = departmentName;
    }
}
