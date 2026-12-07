package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.entity.RoommateProfile;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

final class RoommateFeatures {
    record Preference(String code, String name, String type, JsonNode self, JsonNode preferred, boolean mandatory, int importance) {
        Preference {
            // Matching compares each person's own habits, including legacy profiles.
            preferred = self;
            mandatory = false;
            importance = 3;
        }
    }
    record Direction(double score, double coverage, int compared) {}
    record Pair(double[] values, List<String> explanations) {}
    record Area(String full, String city) {}

    private RoommateFeatures() {}

    static boolean compatible(Map<Long,Preference> preferences, Map<Long,Preference> candidate) {
        return preferences.entrySet().stream().filter(entry -> entry.getValue().mandatory())
            .allMatch(entry -> {
                var actual = candidate.get(entry.getKey());
                if (actual == null || actual.self() == null || actual.self().isNull()) return false;
                var wanted = entry.getValue().preferred();
                var type = entry.getValue().type();
                if (wanted == null || wanted.isNull()) return false;
                if ("NUMBER".equals(type) && wanted.isNumber() && actual.self().isNumber()) {
                    return wanted.decimalValue().compareTo(actual.self().decimalValue()) == 0;
                }
                if ("RANGE".equals(type)) {
                    return similarity(entry.getValue(), actual.self()) == 1;
                }
                return wanted.equals(actual.self());
            });
    }

    static Pair build(RoommateProfile a, RoommateProfile b, Map<Long,Preference> first, Map<Long,Preference> second) {
        boolean budgetMissing = a.getBudgetMin() == null || a.getBudgetMax() == null
            || b.getBudgetMin() == null || b.getBudgetMax() == null;
        double budget = budgetMissing ? 0 : overlap(a.getBudgetMin(), a.getBudgetMax(), b.getBudgetMin(), b.getBudgetMax());
        Area al = area(a.getPreferredLocation()), bl = area(b.getPreferredLocation());
        boolean locationMissing = al.full().isBlank() || bl.full().isBlank();
        double locationMatch = locationMissing ? 0 : al.full().equals(bl.full()) ? 1
            : !al.city().isBlank() && al.city().equals(bl.city()) ? 0.5 : 0;
        boolean dateMissing = a.getAvailableFrom() == null || b.getAvailableFrom() == null;
        double date = dateMissing ? 0 : Math.max(0, 1 - Math.abs(ChronoUnit.DAYS.between(a.getAvailableFrom(), b.getAvailableFrom())) / 30.0);
        boolean housing = a.getHousingStatus() != null && b.getHousingStatus() != null
            && ("NO_ACCOMMODATION".equals(a.getHousingStatus()) || "NO_ACCOMMODATION".equals(b.getHousingStatus()));
        Direction ab = direction(first, second), ba = direction(second, first);
        var explanations = new java.util.ArrayList<String>();
        if (budget > 0) explanations.add("Khoảng ngân sách có phần giao nhau");
        if (locationMatch == 1) explanations.add("Cùng khu vực mong muốn");
        else if (locationMatch > 0) explanations.add("Cùng thành phố, khác khu vực mong muốn");
        if (!dateMissing && date >= 0.75) explanations.add("Thời điểm có thể ở ghép gần nhau");
        if (ab.compared() + ba.compared() > 0 && (ab.score() + ba.score()) / 2 >= 0.75)
            explanations.add("Các tiêu chí sinh hoạt đã đối chiếu có mức đáp ứng cao");
        return new Pair(new double[]{budget, budgetMissing ? 1 : 0, locationMatch, locationMissing ? 1 : 0,
            date, dateMissing ? 1 : 0, housing ? 1 : 0, (ab.score()+ba.score())/2, Math.min(ab.score(), ba.score()),
            (ab.coverage()+ba.coverage())/2, ab.compared()+ba.compared()}, explanations);
    }

    static Area area(String raw) {
        String full = Normalizer.normalize(RoomVectors.clean(raw), Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).replace('đ', 'd')
            .replaceAll("[^a-z0-9]+", " ").strip()
            .replaceAll("\\b(?:thanh pho|tp)\\s+", "")
            .replaceAll("\\b(?:tphcm|hcm|sai gon)\\b", "ho chi minh");
        String city = List.of("ha noi", "da nang", "ho chi minh").stream()
            .filter(name -> (" " + full + " ").contains(" " + name + " ")).findFirst().orElse("");
        return new Area(full, city);
    }

    /** Convert the shared features to the documented fallback rule score (0..100). */
    static int ruleScore(Pair pair) {
        double[] v = pair.values();
        double budget = v[1] == 1 ? 0 : v[0];
        double location = v[3] == 1 ? 0 : v[2];
        double date = v[5] == 1 ? 0 : v[4];
        double lifestyle = v[10] == 0 ? 0 : Math.max(0, Math.min(1, v[7]));
        double score = .25 * budget + .20 * location + .15 * date + .40 * lifestyle;
        return (int) Math.round(Math.max(0, Math.min(1, score)) * 100);
    }

    static double overlap(BigDecimal a, BigDecimal b, BigDecimal c, BigDecimal d) {
        return overlap(a.doubleValue(), b.doubleValue(), c.doubleValue(), d.doubleValue());
    }

    private static double overlap(double a, double b, double c, double d) {
        double union = Math.max(b, d) - Math.min(a, c);
        return union == 0 ? 1 : Math.max(0, Math.min(b, d) - Math.max(a, c)) / union;
    }

    private static Direction direction(Map<Long,Preference> preferences, Map<Long,Preference> candidate) {
        double total = 0, available = 0, points = 0;
        int compared = 0;
        for (var entry : preferences.entrySet()) {
            var preference = entry.getValue();
            if (preference.preferred() == null || preference.preferred().isNull() || preference.importance() <= 0) continue;
            double weight = preference.importance();
            total += weight;
            var actual = candidate.get(entry.getKey());
            if (actual == null || actual.self() == null || actual.self().isNull()) continue;
            available += weight;
            points += weight * similarity(preference, actual.self());
            compared++;
        }
        return new Direction(available == 0 ? 0 : points / available, total == 0 ? 0 : available / total, compared);
    }

    private static double similarity(Preference preference, JsonNode actual) {
        JsonNode wanted = preference.preferred();
        if (wanted == null || wanted.isNull() || actual == null || actual.isNull()) return 0;
        return switch (preference.type()) {
            case "NUMBER" -> {
                if (!wanted.isNumber() || !actual.isNumber()
                        || !Double.isFinite(wanted.asDouble()) || !Double.isFinite(actual.asDouble())) yield 0;
                double difference = Math.abs(wanted.asDouble() - actual.asDouble());
                if ("CLEANLINESS".equals(preference.code()) || "NOISE_LEVEL".equals(preference.code()))
                    yield Math.max(0, 1 - difference / 4);
                yield 1 / (1 + difference / Math.max(1, Math.abs(wanted.asDouble())));
            }
            case "TIME" -> {
                if (!wanted.isTextual() || !actual.isTextual()) yield 0;
                try {
                    long minutes = Math.abs(ChronoUnit.MINUTES.between(LocalTime.parse(wanted.asText()), LocalTime.parse(actual.asText())));
                    yield 1 - Math.min(minutes, 1440 - minutes) / 720.0;
                } catch (java.time.DateTimeException e) { yield 0; }
            }
            case "RANGE" -> {
                if (wanted.isNumber() && actual.isNumber()) {
                    double difference = Math.abs(wanted.asDouble() - actual.asDouble());
                    yield 1 / (1 + difference / Math.max(1, Math.max(Math.abs(wanted.asDouble()), Math.abs(actual.asDouble()))));
                }
                if (!wanted.isArray() || wanted.size() != 2 || !wanted.get(0).isNumber() || !wanted.get(1).isNumber()) yield 0;
                double lower = wanted.get(0).asDouble(), upper = wanted.get(1).asDouble();
                if (!Double.isFinite(lower) || !Double.isFinite(upper)) yield 0;
                if (actual.isNumber()) yield actual.asDouble() >= lower && actual.asDouble() <= upper ? 1 : 0;
                if (!actual.isArray() || actual.size() != 2 || !actual.get(0).isNumber() || !actual.get(1).isNumber()) yield 0;
                if (!Double.isFinite(actual.get(0).asDouble()) || !Double.isFinite(actual.get(1).asDouble())) yield 0;
                yield overlap(lower, upper, actual.get(0).asDouble(), actual.get(1).asDouble());
            }
            default -> Objects.equals(wanted, actual) ? 1 : 0;
        };
    }
}
