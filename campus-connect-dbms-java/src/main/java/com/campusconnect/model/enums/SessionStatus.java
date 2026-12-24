package com.campusconnect.model.enums;

/**
 * Lifecycle status of a scheduled peer-learning session.
 */
public enum SessionStatus {
    SCHEDULED("scheduled"),
    COMPLETED("completed"),
    CANCELLED("cancelled");

    private final String dbValue;

    SessionStatus(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    public static SessionStatus fromDbValue(String value) {
        for (SessionStatus status : values()) {
            if (status.dbValue.equalsIgnoreCase(value) || status.name().equalsIgnoreCase(value)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Invalid SessionStatus: " + value);
    }
}
