package com.troday.api.exception;

/** Application failures. Their HTTP representation belongs to the web adapter. */
public enum Failure {
    INVALID_INPUT,
    UNAUTHENTICATED,
    FORBIDDEN,
    NOT_FOUND,
    CONFLICT,
    VERSION_REQUIRED,
    RATE_LIMITED,
    UNAVAILABLE
}
