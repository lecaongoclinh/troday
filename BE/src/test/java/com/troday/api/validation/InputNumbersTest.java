package com.troday.api.validation;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.TextNode;
import com.troday.api.exception.DomainException;

import org.junit.jupiter.api.Test;

class InputNumbersTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void rejectsCoercionAndOverflow() throws Exception {
        for (String json : new String[]{"true", "null", "[]", "{}", "1.5", "-1", "1e2"}) {
            var value = mapper.readTree(json);
            assertThrows(DomainException.class, () -> InputNumbers.integer(value, "capacity"));
            assertThrows(DomainException.class, () -> InputNumbers.id(value, "roomId"));
        }
        assertThrows(DomainException.class, () -> InputNumbers.id(new TextNode("9223372036854775808"), "id"));
        assertThrows(DomainException.class, () -> InputNumbers.integer(new TextNode("2147483648"), "capacity"));
        assertEquals(30, InputNumbers.integer(new TextNode("30"), "durationMinutes"));
        assertEquals(77, InputNumbers.id(mapper.readTree("77"), "id"));
    }

    @Test
    void matchesStoredPrecision() {
        for (String input : new String[]{"", "abc", "1e3", "1.234", "-1", "10000000000000", "1,000"}) {
            assertThrows(DomainException.class, () -> InputNumbers.money(new TextNode(input), "price"));
        }
        assertEquals("9999999999999.99", InputNumbers.money(new TextNode("9999999999999.99"), "price").toPlainString());
        assertEquals("20.50", InputNumbers.decimal(new TextNode("20.50"), "area", 8, 2).toPlainString());
        assertThrows(DomainException.class, () -> InputNumbers.decimal(new TextNode("100000000"), "area", 8, 2));
        assertEquals("0.001", InputNumbers.decimal(new TextNode("0.001"), "meter", 9, 3).toPlainString());
        assertThrows(DomainException.class, () -> InputNumbers.decimal(new TextNode("0.0001"), "meter", 9, 3));
    }
}
