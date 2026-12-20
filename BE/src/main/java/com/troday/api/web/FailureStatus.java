package com.troday.api.web;

import com.troday.api.exception.Failure;

public final class FailureStatus {
    private FailureStatus() {}

    public static int of(Failure failure) {
        return switch (failure) {
            case INVALID_INPUT -> 422;
            case UNAUTHENTICATED -> 401;
            case FORBIDDEN -> 403;
            case NOT_FOUND -> 404;
            case CONFLICT -> 409;
            case VERSION_REQUIRED -> 428;
            case RATE_LIMITED -> 429;
            case UNAVAILABLE -> 503;
        };
    }
}
