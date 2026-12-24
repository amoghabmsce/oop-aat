package com.campusconnect.exception;

/**
 * Thrown on unique constraint violations (e.g. duplicate email, duplicate request).
 */
public class DuplicateResourceException extends BusinessRuleException {

    public DuplicateResourceException(String message) {
        super("DUPLICATE_RESOURCE", message, 409);
    }
}
