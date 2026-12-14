package com.troday.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.dto.Actor;
import com.troday.api.dto.OperationContext;
import com.troday.api.exception.DomainException;
import com.troday.api.service.ResultPage;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

class ResultPageTest {
    private final ResultPage pages = new ResultPage(new ObjectMapper());

    @Test
    void searchAndFiltersAreAppliedBeforePagination() {
        var rows =
                List.of(
                        Map.of("id", 1, "name", "Phòng Đẹp", "status", "ACTIVE"),
                        Map.of("id", 2, "name", "Phòng đẹp khác", "status", "HIDDEN"),
                        Map.of("id", 3, "name", "Phòng đẹp thứ ba", "status", "ACTIVE"));
        var result =
                pages.apply(
                        rows,
                        context(
                                Map.of(
                                        "q",
                                        "phong dep",
                                        "status",
                                        "ACTIVE",
                                        "page",
                                        "2",
                                        "pageSize",
                                        "1")));
        assertThat(result.get("totalItems")).isEqualTo(2);
        assertThat(result.get("items")).isEqualTo(List.of(rows.get(2)));
    }

    @Test
    void databasePagesArePreservedWithoutRepagination() {
        Map<String, Object> result =
                Map.of(
                        "items",
                        List.of(Map.of("id", 1)),
                        "page",
                        2,
                        "pageSize",
                        20,
                        "totalItems",
                        21,
                        "totalPages",
                        2);
        assertThat(pages.apply(result, context(Map.of("pageSize", "1")))).isEqualTo(result);
    }

    @Test
    void largePageNumberProducesAnEmptyPageWithoutIntegerOverflow() {
        var result =
                pages.apply(
                        List.of(Map.of("id", 1)),
                        context(
                                Map.of(
                                        "page",
                                        String.valueOf(Integer.MAX_VALUE),
                                        "pageSize",
                                        "100")));
        assertThat((List<?>) result.get("items")).isEmpty();
    }

    @Test
    void invalidPageSizeRaisesAnApplicationFailure() {
        assertThatThrownBy(() -> pages.apply(List.of(), context(Map.of("pageSize", "101"))))
                .isInstanceOf(DomainException.class);
    }

    private OperationContext context(Map<String, String> criteria) {
        return new OperationContext(Actor.anonymous(), criteria, null);
    }
}
