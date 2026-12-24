package com.campusconnect.exception;

/**
 * Base custom exception for domain/business rule violations in Campus Connect.
 * Demonstrates Custom Exception hierarchy and HTTP status/code mapping.
 */
public class BusinessRuleException extends RuntimeException {

    private final String errorCode;
    private final int httpStatus;

    public BusinessRuleException(String errorCode, String message) {
        this(errorCode, message, 400);
    }

    public BusinessRuleException(String errorCode, String message, int httpStatus) {
        super(message);
        this.errorCode = errorCode;
        this.httpStatus = httpStatus;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public int getHttpStatus() {
        return httpStatus;
    }
}
