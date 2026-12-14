package com.troday.api.catalog;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public final class RoommateAreas {
    public record Area(String code, String provinceCode, String label) {}

    public static final Map<String, Area> BY_CODE = load();

    private RoommateAreas() {}

    private static Map<String, Area> load() {
        var source = RoommateAreas.class.getResourceAsStream("/roommate-areas.tsv");
        if (source == null) throw new IllegalStateException("Missing roommate area catalog");
        Map<String, Area> areas = new LinkedHashMap<>();
        try (var reader =
                new BufferedReader(new InputStreamReader(source, StandardCharsets.UTF_8))) {
            for (String line; (line = reader.readLine()) != null; ) {
                if (line.startsWith("#")) continue;
                String[] fields = line.split("\t", 3);
                String code = fields[0];
                String province = fields[1];
                String label = fields[2];
                if (!code.equals(province)) label += ", " + areas.get(province).label();
                areas.put(code, new Area(code, province, label));
            }
        } catch (IOException e) {
            throw new IllegalStateException("Cannot load roommate area catalog", e);
        }
        return Collections.unmodifiableMap(areas);
    }
}
