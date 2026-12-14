package com.troday.api.web;

import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import jakarta.servlet.http.HttpServletRequest;

public final class WebParameters {
    private WebParameters() {}

    public static int positive(HttpServletRequest request, String key, int fallback, int max) {
        String value = request.getParameter(key);
        if (value == null) return fallback;
        try {
            int number = Integer.parseInt(value);
            if (number >= 1 && number <= max) return number;
        } catch (NumberFormatException ignored) {
        }
        throw new DomainException(Failure.INVALID_INPUT, key + " phải từ 1 đến " + max);
    }
}
