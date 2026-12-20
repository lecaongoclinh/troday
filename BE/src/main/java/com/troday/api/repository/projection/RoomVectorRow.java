package com.troday.api.repository.projection;

import java.time.LocalDateTime;
import java.util.List;

public record RoomVectorRow(
        long id,
        LocalDateTime published,
        String title,
        String content,
        String address,
        String areaLabel,
        String provinceCode,
        String localityCode,
        String area,
        String rentPrice,
        String capacity,
        List<String> amenities,
        String sourceHash,
        int dimension,
        byte[] embedding) {}
