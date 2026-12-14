package com.troday.api;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.TestFactory;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Exercise each entity boundary whose database CHECK has been removed. */
class EntityValueValidationTest {
    @org.junit.jupiter.api.Test
    void retiredResidencyPurposeCannotBeIssued() {
        var token = new com.troday.api.entity.VerificationToken();
        DomainException failure =
                assertThrows(DomainException.class, () -> token.setPurpose("OCCUPANT_LINK"));
        assertEquals(Failure.INVALID_INPUT, failure.failure());
    }

    @TestFactory
    List<DynamicTest> removedChecksHaveEquivalentEntityValidation() throws Exception {
        JsonNode policy =
                new ObjectMapper()
                        .readTree(Path.of("tests/fixtures/constraint-policy.json").toFile());
        List<DynamicTest> tests = new ArrayList<>();
        for (JsonNode rule : policy.get("applicationRules")) {
            Class<?> type = Class.forName("com.troday.api.entity." + rule.get("entity").asText());
            Method setter = type.getMethod(rule.get("setter").asText(), String.class);
            String name = rule.get("check").asText();
            tests.add(
                    DynamicTest.dynamicTest(
                            name + " accepts allowed values",
                            () -> {
                                Object entity = type.getDeclaredConstructor().newInstance();
                                for (JsonNode value : rule.get("values"))
                                    setter.invoke(entity, value.asText());
                                if (rule.get("nullable").asBoolean())
                                    setter.invoke(entity, new Object[] {null});
                                else assertRejected(setter, entity, null);
                            }));
            tests.add(
                    DynamicTest.dynamicTest(
                            name + " rejects unknown values",
                            () ->
                                    assertRejected(
                                            setter,
                                            type.getDeclaredConstructor().newInstance(),
                                            "__INVALID__")));
        }
        for (JsonNode rule : policy.get("scalarRules")) {
            Class<?> type = Class.forName("com.troday.api.entity." + rule.get("entity").asText());
            String javaType = rule.get("javaType").asText();
            Class<?> parameter =
                    switch (javaType) {
                        case "BigDecimal" -> BigDecimal.class;
                        case "Integer" -> Integer.class;
                        case "LocalDate" -> LocalDate.class;
                        default -> throw new IllegalStateException(javaType);
                    };
            Method setter = type.getMethod(rule.get("setter").asText(), parameter);
            boolean positive = rule.get("validator").asText().equals("positive");
            Object valid =
                    switch (javaType) {
                        case "BigDecimal" -> BigDecimal.ZERO;
                        case "Integer" -> positive ? 1 : 0;
                        default -> LocalDate.of(2026, 12, 1);
                    };
            Object invalid =
                    switch (javaType) {
                        case "BigDecimal" -> BigDecimal.valueOf(-1);
                        case "Integer" -> positive ? 0 : -1;
                        default -> LocalDate.of(2026, 12, 2);
                    };
            String name = rule.get("check").asText();
            tests.add(
                    DynamicTest.dynamicTest(
                            name + " accepts valid values",
                            () -> {
                                Object entity = type.getDeclaredConstructor().newInstance();
                                setter.invoke(entity, valid);
                                setter.invoke(entity, new Object[] {null});
                            }));
            tests.add(
                    DynamicTest.dynamicTest(
                            name + " rejects invalid values",
                            () ->
                                    assertRejected(
                                            setter,
                                            type.getDeclaredConstructor().newInstance(),
                                            invalid)));
        }
        return tests;
    }

    private static void assertRejected(Method setter, Object entity, Object value) {
        InvocationTargetException error =
                assertThrows(InvocationTargetException.class, () -> setter.invoke(entity, value));
        DomainException domain = assertInstanceOf(DomainException.class, error.getCause());
        assertEquals(Failure.INVALID_INPUT, domain.failure());
    }
}
