package com.troday.api.repository.projection;

import com.fasterxml.jackson.databind.JsonNode;

public final class RoommateFeaturesData {
    private RoommateFeaturesData() {}

    public record Preference(
            String code,
            String name,
            String type,
            JsonNode self,
            JsonNode preferred,
            boolean mandatory,
            int importance) {}
}
