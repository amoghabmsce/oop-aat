package com.campusconnect.exception;

/**
 * Thrown when a requested entity does not exist in the database.
 */
public class ResourceNotFoundException extends BusinessRuleException {

    public ResourceNotFoundException(String resourceName, Object id) {
        super("NOT_FOUND", resourceName + " with id " + id + " was not found.", 404);
    }
}
