package com.troday.api.dto;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

public record PageResult<T>(List<T> items, int page, int pageSize, long totalItems) {
    public <R> PageResult<R> map(Function<? super T, ? extends R> mapper) {
        List<R> mapped = items.stream().map(mapper).map(value -> (R) value).toList();
        return new PageResult<>(mapped, page, pageSize, totalItems);
    }

    public Map<String, Object> asMap() {
        return Map.of(
                "items",
                items,
                "page",
                page,
                "pageSize",
                pageSize,
                "totalItems",
                totalItems,
                "totalPages",
                (totalItems + pageSize - 1) / pageSize,
                "hasNext",
                (long) page * pageSize < totalItems);
    }
}
