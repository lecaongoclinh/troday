package com.troday.api.validation;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import java.math.BigDecimal;

/** Parse form values without Jackson's implicit truncation or fallback to zero. */
public final class InputNumbers {
    private InputNumbers() {}

    public static long id(JsonNode value, String field) {
        String text = scalar(value, field);
        if (!text.matches("[1-9][0-9]{0,18}")) throw invalid(field);
        try {
            return Long.parseLong(text);
        } catch (NumberFormatException ex) {
            throw invalid(field);
        }
    }

    public static int integer(JsonNode value, String field) {
        String text = scalar(value, field);
        if (!text.matches("[0-9]{1,10}")) throw invalid(field);
        try {
            return Integer.parseInt(text);
        } catch (NumberFormatException ex) {
            throw invalid(field);
        }
    }

    public static BigDecimal money(JsonNode value, String field) {
        return decimal(value, field, 13, 2);
    }

    public static BigDecimal decimal(JsonNode value, String field, int digits, int scale) {
        String text = scalar(value, field);
        if (value.isTextual() && !text.matches("[0-9]{1," + digits + "}([.][0-9]{1," + scale + "})?"))
            throw invalid(field);
        BigDecimal number = value.isNumber() ? value.decimalValue() : new BigDecimal(text);
        if (number.signum() < 0 || number.scale() > scale
                || number.precision() - number.scale() > digits) throw invalid(field);
        return number.scale() < 0 ? number.setScale(0) : number;
    }

    private static String scalar(JsonNode value, String field) {
        if (value == null || (!value.isNumber() && !value.isTextual())
                || (value.isFloatingPointNumber() && !Double.isFinite(value.doubleValue())))
            throw invalid(field);
        return value.asText();
    }

    private static DomainException invalid(String field) {
        return new DomainException(Failure.INVALID_INPUT, field + " không hợp lệ");
    }
}
