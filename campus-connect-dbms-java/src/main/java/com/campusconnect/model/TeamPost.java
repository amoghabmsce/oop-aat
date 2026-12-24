package com.campusconnect.model;

import com.campusconnect.model.enums.PostStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Objects;
import java.util.Set;

/**
 * Represents a team recruitment post for a hackathon or campus event.
 * Extends abstract {@link Post} and uses Java Time API ({@link LocalDate}).
 */
public class TeamPost extends Post {

    private String eventName;
    private LocalDate eventDate;
    private LocalDate applyBy;
    private String eventLocation;
    private int teamSize;
    private Set<Integer> requiredSkillIds = new LinkedHashSet<>();

    // Optional read-only display fields populated by DAO joins
    private String hostName;
    private int admittedCount;
    private Set<String> requiredSkillNames = new LinkedHashSet<>();

    public TeamPost() {
        super();
    }

    public TeamPost(Integer id, int hostId, String title, String eventName,
                    LocalDate eventDate, LocalDate applyBy, String eventLocation,
                    String description, int teamSize, PostStatus status,
                    LocalDateTime createdAt, Set<Integer> requiredSkillIds) {
        super(id, hostId, title, description, status, createdAt);
        if (eventName == null || eventName.trim().length() < 2) {
            throw new IllegalArgumentException("eventName must be at least 2 characters");
        }
        Objects.requireNonNull(eventDate, "eventDate is required");
        Objects.requireNonNull(applyBy, "applyBy is required");
        if (applyBy.isAfter(eventDate)) {
            throw new IllegalArgumentException("applyBy date cannot be after eventDate");
        }
        if (teamSize < 2 || teamSize > 10) {
            throw new IllegalArgumentException("teamSize must be between 2 and 10");
        }
        this.eventName = eventName.trim();
        this.eventDate = eventDate;
        this.applyBy = applyBy;
        this.eventLocation = eventLocation != null ? eventLocation.trim() : "";
        this.teamSize = teamSize;
        if (requiredSkillIds != null) {
            this.requiredSkillIds = new LinkedHashSet<>(requiredSkillIds);
        }
    }

    public boolean isExpired(LocalDate today) {
        return applyBy != null && today != null && applyBy.isBefore(today);
    }

    @Override
    public String getSummary() {
        return "[TEAM] " + getTitle() + " for " + eventName + " (max " + teamSize + ")";
    }

    public String getEventName() {
        return eventName;
    }

    public void setEventName(String eventName) {
        this.eventName = eventName;
    }

    public LocalDate getEventDate() {
        return eventDate;
    }

    public void setEventDate(LocalDate eventDate) {
        this.eventDate = eventDate;
    }

    public LocalDate getApplyBy() {
        return applyBy;
    }

    public void setApplyBy(LocalDate applyBy) {
        this.applyBy = applyBy;
    }

    public String getEventLocation() {
        return eventLocation;
    }

    public void setEventLocation(String eventLocation) {
        this.eventLocation = eventLocation;
    }

    public int getTeamSize() {
        return teamSize;
    }

    public void setTeamSize(int teamSize) {
        this.teamSize = teamSize;
    }

    public Set<Integer> getRequiredSkillIds() {
        return Collections.unmodifiableSet(requiredSkillIds);
    }

    public void setRequiredSkillIds(Set<Integer> requiredSkillIds) {
        this.requiredSkillIds = requiredSkillIds != null ? new LinkedHashSet<>(requiredSkillIds) : new LinkedHashSet<>();
    }

    public String getHostName() {
        return hostName;
    }

    public void setHostName(String hostName) {
        this.hostName = hostName;
    }

    public int getAdmittedCount() {
        return admittedCount;
    }

    public void setAdmittedCount(int admittedCount) {
        this.admittedCount = admittedCount;
    }

    /**
     * Host takes 1 seat, so total occupied seats = 1 + admittedCount (matches v_team_roster).
     */
    public int getOccupiedSeats() {
        return 1 + admittedCount;
    }

    public boolean isFull() {
        return getOccupiedSeats() >= teamSize;
    }

    public Set<String> getRequiredSkillNames() {
        return Collections.unmodifiableSet(requiredSkillNames);
    }

    public void setRequiredSkillNames(Set<String> requiredSkillNames) {
        this.requiredSkillNames = requiredSkillNames != null ? new LinkedHashSet<>(requiredSkillNames) : new LinkedHashSet<>();
    }
}
