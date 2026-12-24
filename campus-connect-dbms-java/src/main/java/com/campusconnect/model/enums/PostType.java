package com.campusconnect.model.enums;

/**
 * Whether a skill post offers to teach or asks to learn a skill.
 */
public enum PostType {
    TEACH("teach"),
    LEARN("learn");

    private final String dbValue;

    PostType(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    public static PostType fromDbValue(String value) {
        for (PostType type : values()) {
            if (type.dbValue.equalsIgnoreCase(value) || type.name().equalsIgnoreCase(value)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Invalid PostType: " + value);
    }
}
