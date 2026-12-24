package com.campusconnect.exception;

/**
 * Thrown when a student tries to send a skill request on their own post
 * or apply to their own team post.
 */
public class SelfRequestException extends BusinessRuleException {

    public SelfRequestException(String message) {
        super("SELF_REQUEST_NOT_ALLOWED", message, 400);
    }
}
