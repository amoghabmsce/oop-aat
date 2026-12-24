package com.campusconnect.model;

import com.campusconnect.model.enums.PostStatus;

import java.time.LocalDateTime;
import java.util.Objects;

/**
 * Abstract base class for user-authored posts in Campus Connect.
 * Demonstrates Abstraction, Inheritance, Encapsulation, and Constructor Validation.
 */
public abstract class Post {

    private Integer id;
    private int authorId;
    private String title;
    private String description;
    private PostStatus status;
    private LocalDateTime createdAt;

    protected Post() {
    }

    protected Post(Integer id, int authorId, String title, String description,
                   PostStatus status, LocalDateTime createdAt) {
        if (authorId <= 0) {
            throw new IllegalArgumentException("authorId must be positive");
        }
        if (title == null || title.trim().length() < 3) {
            throw new IllegalArgumentException("title must be at least 3 characters");
        }
        if (description == null || description.trim().length() < 10) {
            throw new IllegalArgumentException("description must be at least 10 characters");
        }
        this.id = id;
        this.authorId = authorId;
        this.title = title.trim();
        this.description = description.trim();
        this.status = Objects.requireNonNullElse(status, PostStatus.OPEN);
        this.createdAt = createdAt != null ? createdAt : LocalDateTime.now();
    }

    /**
     * Polymorphic summary implemented differently by SkillPost and TeamPost.
     */
    public abstract String getSummary();

    public boolean isOpen() {
        return this.status == PostStatus.OPEN;
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public int getAuthorId() {
        return authorId;
    }

    public void setAuthorId(int authorId) {
        this.authorId = authorId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public PostStatus getStatus() {
        return status;
    }

    public void setStatus(PostStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
