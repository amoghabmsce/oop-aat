package com.campusconnect.model;

import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.PostType;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Objects;
import java.util.Set;

/**
 * Represents a peer skill-sharing post (teach or learn).
 * Extends abstract {@link Post} and uses a {@link Set} for unique skill IDs.
 */
public class SkillPost extends Post {

    private int categoryId;
    private PostType postType;
    private String availability;
    private Set<Integer> skillIds = new LinkedHashSet<>();

    // Optional read-only display fields populated by DAO joins
    private String authorName;
    private String categoryName;
    private Set<String> skillNames = new LinkedHashSet<>();

    public SkillPost() {
        super();
    }

    public SkillPost(Integer id, int authorId, int categoryId, PostType postType,
                     String title, String description, String availability,
                     PostStatus status, LocalDateTime createdAt, Set<Integer> skillIds) {
        super(id, authorId, title, description, status, createdAt);
        if (categoryId <= 0) {
            throw new IllegalArgumentException("categoryId must be positive");
        }
        this.categoryId = categoryId;
        this.postType = Objects.requireNonNull(postType, "postType is required");
        this.availability = availability != null ? availability.trim() : "";
        if (skillIds != null) {
            if (skillIds.size() > 5) {
                throw new IllegalArgumentException("A skill post can have at most 5 skills");
            }
            this.skillIds = new LinkedHashSet<>(skillIds);
        }
    }

    @Override
    public String getSummary() {
        return "[" + (postType != null ? postType.getDbValue().toUpperCase() : "POST") + "] "
                + getTitle() + " (" + getStatus().getDbValue() + ")";
    }

    public int getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(int categoryId) {
        this.categoryId = categoryId;
    }

    public PostType getPostType() {
        return postType;
    }

    public void setPostType(PostType postType) {
        this.postType = postType;
    }

    public String getAvailability() {
        return availability;
    }

    public void setAvailability(String availability) {
        this.availability = availability;
    }

    public Set<Integer> getSkillIds() {
        return Collections.unmodifiableSet(skillIds);
    }

    public void setSkillIds(Set<Integer> skillIds) {
        this.skillIds = skillIds != null ? new LinkedHashSet<>(skillIds) : new LinkedHashSet<>();
    }

    public String getAuthorName() {
        return authorName;
    }

    public void setAuthorName(String authorName) {
        this.authorName = authorName;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public Set<String> getSkillNames() {
        return Collections.unmodifiableSet(skillNames);
    }

    public void setSkillNames(Set<String> skillNames) {
        this.skillNames = skillNames != null ? new LinkedHashSet<>(skillNames) : new LinkedHashSet<>();
    }
}
