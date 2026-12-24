package com.campusconnect.model.enums;

/**
 * Status shared by both SkillPost and TeamPost.
 */
public enum PostStatus {
    OPEN("open"),
    CLOSED("closed");

    private final String dbValue;

    PostStatus(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    public static PostStatus fromDbValue(String value) {
        for (PostStatus status : values()) {
            if (status.dbValue.equalsIgnoreCase(value) || status.name().equalsIgnoreCase(value)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Invalid PostStatus: " + value);
    }
}
