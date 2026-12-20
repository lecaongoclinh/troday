package com.troday.api.exception;

public class DomainException extends RuntimeException {
    private final Failure failure;

    public DomainException(Failure failure, String message) {
        super(message);
        this.failure = failure;
    }

    public Failure failure() {
        return failure;
    }
}
