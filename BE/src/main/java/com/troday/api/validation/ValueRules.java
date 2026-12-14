package com.troday.api.validation;

import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;

/** Scalar invariants enforced whenever application code assigns a domain value. */
public final class ValueRules {
    private ValueRules() {}

    public static String oneOf(String value, String field, boolean nullable, String... allowed) {
        if (value == null && nullable) return null;
        if (value == null || !Arrays.asList(allowed).contains(value)) throw invalid(field);
        return value;
    }

    public static BigDecimal nonNegative(BigDecimal value, String field) {
        if (value != null && value.signum() < 0) throw invalid(field);
        return value;
    }

    public static Integer nonNegative(Integer value, String field) {
        if (value != null && value < 0) throw invalid(field);
        return value;
    }

    public static Integer positive(Integer value, String field) {
        if (value != null && value <= 0) throw invalid(field);
        return value;
    }

    public static LocalDate monthStart(LocalDate value, String field) {
        if (value != null && value.getDayOfMonth() != 1) throw invalid(field);
        return value;
    }

    private static DomainException invalid(String field) {
        return new DomainException(Failure.INVALID_INPUT, field + " không hợp lệ");
    }
}
