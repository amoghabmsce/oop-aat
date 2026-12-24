package com.campusconnect.model.enums;

/**
 * Lifecycle status of a skill request.
 */
public enum RequestStatus {
    PENDING("pending"),
    CONFIRMED("confirmed"),
    DECLINED("declined"),
    CANCELLED("cancelled");

    private final String dbValue;

    RequestStatus(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    public static RequestStatus fromDbValue(String value) {
        for (RequestStatus status : values()) {
            if (status.dbValue.equalsIgnoreCase(value) || status.name().equalsIgnoreCase(value)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Invalid RequestStatus: " + value);
    }
}
