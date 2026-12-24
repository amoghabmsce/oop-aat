package com.campusconnect.model.enums;

/**
 * Membership status of a student applying to or admitted into a team post.
 */
public enum TeamMemberStatus {
    PENDING("pending"),
    MEMBER("member"),
    DECLINED("declined");

    private final String dbValue;

    TeamMemberStatus(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    public static TeamMemberStatus fromDbValue(String value) {
        for (TeamMemberStatus status : values()) {
            if (status.dbValue.equalsIgnoreCase(value) || status.name().equalsIgnoreCase(value)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Invalid TeamMemberStatus: " + value);
    }
}
