package com.troday.api.dto.post;

import java.math.BigDecimal;
import java.util.Set;

public record RoomSearchCriteria(
        BigDecimal minArea,
        BigDecimal maxArea,
        BigDecimal minRent,
        BigDecimal maxRent,
        BigDecimal lat,
        BigDecimal lng,
        BigDecimal radiusKm,
        Set<String> amenities,
        String provinceCode,
        String houseId,
        String roomId,
        String localityCode,
        BigDecimal minCapacity) {}
