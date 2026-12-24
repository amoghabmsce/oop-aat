package com.campusconnect.exception;

/**
 * Thrown when a student exceeds the maximum allowed pending skill requests (5).
 */
public class PendingRequestLimitException extends BusinessRuleException {

    public PendingRequestLimitException(int maxAllowed) {
        super("PENDING_REQUEST_LIMIT_REACHED",
                "Cannot have more than " + maxAllowed + " pending skill requests at a time.", 409);
    }
}
