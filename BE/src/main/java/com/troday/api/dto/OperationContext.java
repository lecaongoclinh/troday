package com.troday.api.dto;

import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/** Transport-independent identity, search criteria and optimistic concurrency input. */
public record OperationContext(Actor actor, Map<String, String> criteria, String expectedVersion) {
    public OperationContext {
        actor = actor == null ? Actor.anonymous() : actor;
        criteria = Collections.unmodifiableMap(new LinkedHashMap<>(criteria));
    }

    public String parameter(String name) {
        return criteria.get(name);
    }

    public OperationContext withParameter(String name, String value) {
        Map<String, String> copy = new LinkedHashMap<>(criteria);
        if (value == null) copy.remove(name);
        else copy.put(name, value);
        return new OperationContext(actor, copy, expectedVersion);
    }

    public int positive(String name, int fallback, int maximum) {
        String value = parameter(name);
        if (value == null) return fallback;
        try {
            int number = Integer.parseInt(value);
            if (number >= 1 && number <= maximum) return number;
        } catch (NumberFormatException ignored) {
        }
        throw new DomainException(Failure.INVALID_INPUT, name + " phải từ 1 đến " + maximum);
    }
}
