package com.troday.api.recommendation;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.catalog.RoommateAreas;
import com.troday.api.entity.RoommateProfile;
import com.troday.api.repository.projection.RoommateFeaturesData.*;
import com.troday.api.repository.projection.RoommateFeaturesData.Preference;

import java.math.BigDecimal;
import java.time.DateTimeException;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

public final class RoommateFeatures {

    public record Direction(double score, double coverage, int compared) {}

    public record Pair(
            double[] values, List<String> explanations, Direction viewer, Direction candidate) {
        public double meanCoverage() {
            return (viewer.coverage() + candidate.coverage()) / 2;
        }

        public double hybridScore(double cosine, double lifestyleWeight) {
            double semantic = Math.max(0, Math.min(1, cosine));
            // Unobserved preferences keep their share of the semantic score in each direction.
            double adjustment =
                    (viewer.coverage() * (viewer.score() - semantic)
                                    + candidate.coverage() * (candidate.score() - semantic))
                            / 2;
            return semantic + lifestyleWeight * adjustment;
        }
    }

    private RoommateFeatures() {}

    public static List<String> lifestyleReasons(
            Map<Long, Preference> viewer, Map<Long, Preference> candidate) {
        // Use only the viewer's priorities and the candidate's public self-description.
        return viewer.entrySet().stream()
                .filter(entry -> entry.getValue().importance() > 0)
                .filter(entry -> {
                    Preference actual = candidate.get(entry.getKey());
                    return actual != null && similarity(entry.getValue(), actual.self()) == 1;
                })
                .map(Map.Entry::getValue)
                .sorted(Comparator.comparingInt(Preference::importance).reversed()
                        .thenComparing(Preference::code))
                .limit(2)
                .map(preference -> {
                    JsonNode value = preference.preferred();
                    String label = value.isBoolean() ? (value.asBoolean() ? "Có" : "Không") : value.asText();
                    return "Phù hợp tiêu chí " + preference.name()
                            + (label.isBlank() ? "" : " (" + label + ")");
                })
                .toList();
    }

    public static boolean compatibleProfiles(
            RoommateProfile a, String genderA, RoommateProfile b, String genderB) {
        return compatibleHousing(a, b)
                && acceptsGender(a.getPreferredGender(), genderB)
                && acceptsGender(b.getPreferredGender(), genderA);
    }

    private static boolean compatibleHousing(RoommateProfile a, RoommateProfile b) {
        return a.getHousingStatus() != null
                && b.getHousingStatus() != null
                && ("NO_ACCOMMODATION".equals(a.getHousingStatus())
                        || "NO_ACCOMMODATION".equals(b.getHousingStatus()));
    }

    public static String genderCode(String value) {
        String code = value == null ? "" : value.strip().toUpperCase(Locale.ROOT);
        return switch (code) {
            case "NAM" -> "MALE";
            case "NỮ" -> "FEMALE";
            case "GIỚI TÍNH THỨ BA", "PHI NHỊ NGUYÊN" -> "NON_BINARY";
            default -> code;
        };
    }

    private static boolean acceptsGender(String preferred, String actual) {
        String wanted = genderCode(preferred);
        return switch (wanted) {
            case "", "ANY" -> true;
            case "MALE", "FEMALE", "NON_BINARY" -> wanted.equals(genderCode(actual));
            default -> false;
        };
    }

    public static boolean compatible(
            Map<Long, Preference> preferences, Map<Long, Preference> candidate) {
        return preferences.entrySet().stream()
                .filter(entry -> entry.getValue().mandatory())
                .allMatch(
                        entry -> {
                            var actual = candidate.get(entry.getKey());
                            if (actual == null || actual.self() == null || actual.self().isNull())
                                return false;
                            var wanted = entry.getValue().preferred();
                            var type = entry.getValue().type();
                            if (wanted == null || wanted.isNull()) return false;
                            if ("NUMBER".equals(type)
                                    && wanted.isNumber()
                                    && actual.self().isNumber()) {
                                return wanted.decimalValue().compareTo(actual.self().decimalValue())
                                        == 0;
                            }
                            if ("RANGE".equals(type)) {
                                return similarity(entry.getValue(), actual.self()) == 1;
                            }
                            return wanted.equals(actual.self());
                        });
    }

    public static Pair build(
            RoommateProfile a,
            RoommateProfile b,
            Map<Long, Preference> first,
            Map<Long, Preference> second) {
        boolean budgetMissing =
                a.getBudgetMin() == null
                        || a.getBudgetMax() == null
                        || b.getBudgetMin() == null
                        || b.getBudgetMax() == null;
        double budget =
                budgetMissing
                        ? 0
                        : overlap(
                                a.getBudgetMin(),
                                a.getBudgetMax(),
                                b.getBudgetMin(),
                                b.getBudgetMax());
        var al = RoommateAreas.BY_CODE.get(a.getPreferredAreaCode());
        var bl = RoommateAreas.BY_CODE.get(b.getPreferredAreaCode());
        boolean locationMissing = al == null || bl == null;
        double locationMatch =
                locationMissing
                        ? 0
                        : al.code().equals(bl.code())
                                ? 1
                                : al.provinceCode().equals(bl.provinceCode()) ? 0.5 : 0;
        boolean dateMissing = a.getAvailableFrom() == null || b.getAvailableFrom() == null;
        double date =
                dateMissing
                        ? 0
                        : Math.max(
                                0,
                                1
                                        - Math.abs(
                                                        ChronoUnit.DAYS.between(
                                                                a.getAvailableFrom(),
                                                                b.getAvailableFrom()))
                                                / 30.0);
        boolean housing = compatibleHousing(a, b);
        Direction ab = direction(first, second), ba = direction(second, first);
        var explanations = new ArrayList<String>();
        if (budget > 0) explanations.add("Khoảng ngân sách có phần giao nhau");
        if (locationMatch == 1) explanations.add("Cùng khu vực mong muốn");
        else if (locationMatch > 0) explanations.add("Cùng tỉnh hoặc thành phố");
        if (!dateMissing && date >= 0.75) explanations.add("Thời điểm có thể ở ghép gần nhau");
        if (ab.compared() + ba.compared() > 0 && (ab.score() + ba.score()) / 2 >= 0.75)
            explanations.add("Các tiêu chí sinh hoạt đã đối chiếu có mức đáp ứng cao");
        return new Pair(
                new double[] {
                    budget,
                    budgetMissing ? 1 : 0,
                    locationMatch,
                    locationMissing ? 1 : 0,
                    date,
                    dateMissing ? 1 : 0,
                    housing ? 1 : 0,
                    (ab.score() + ba.score()) / 2,
                    Math.min(ab.score(), ba.score()),
                    (ab.coverage() + ba.coverage()) / 2,
                    ab.compared() + ba.compared()
                },
                explanations, ab, ba);
    }

    static double overlap(BigDecimal a, BigDecimal b, BigDecimal c, BigDecimal d) {
        return overlap(a.doubleValue(), b.doubleValue(), c.doubleValue(), d.doubleValue());
    }

    private static double overlap(double a, double b, double c, double d) {
        double union = Math.max(b, d) - Math.min(a, c);
        return union == 0 ? 1 : Math.max(0, Math.min(b, d) - Math.max(a, c)) / union;
    }

    private static Direction direction(
            Map<Long, Preference> preferences, Map<Long, Preference> candidate) {
        double total = 0, available = 0, points = 0;
        int compared = 0;
        for (var entry : preferences.entrySet()) {
            var preference = entry.getValue();
            if (preference.preferred() == null
                    || preference.preferred().isNull()
                    || preference.importance() <= 0) continue;
            double weight = preference.importance();
            total += weight;
            var actual = candidate.get(entry.getKey());
            if (actual == null || actual.self() == null || actual.self().isNull()) continue;
            available += weight;
            points += weight * similarity(preference, actual.self());
            compared++;
        }
        return new Direction(
                available == 0 ? 0 : points / available,
                total == 0 ? 0 : available / total,
                compared);
    }

    private static double similarity(Preference preference, JsonNode actual) {
        JsonNode wanted = preference.preferred();
        if (wanted == null || wanted.isNull() || actual == null || actual.isNull()) return 0;
        return switch (preference.type()) {
            case "NUMBER" -> {
                if (!wanted.isNumber()
                        || !actual.isNumber()
                        || !Double.isFinite(wanted.asDouble())
                        || !Double.isFinite(actual.asDouble())) yield 0;
                double difference = Math.abs(wanted.asDouble() - actual.asDouble());
                if ("CLEANLINESS".equals(preference.code())
                        || "NOISE_LEVEL".equals(preference.code()))
                    yield Math.max(0, 1 - difference / 4);
                yield 1 / (1 + difference / Math.max(1, Math.abs(wanted.asDouble())));
            }
            case "TIME" -> {
                if (!wanted.isTextual() || !actual.isTextual()) yield 0;
                try {
                    long minutes =
                            Math.abs(
                                    ChronoUnit.MINUTES.between(
                                            LocalTime.parse(wanted.asText()),
                                            LocalTime.parse(actual.asText())));
                    yield 1 - Math.min(minutes, 1440 - minutes) / 720.0;
                } catch (DateTimeException e) {
                    yield 0;
                }
            }
            case "RANGE" -> {
                if (!wanted.isArray()
                        || wanted.size() != 2
                        || !wanted.get(0).isNumber()
                        || !wanted.get(1).isNumber()) yield 0;
                double lower = wanted.get(0).asDouble(), upper = wanted.get(1).asDouble();
                if (!Double.isFinite(lower) || !Double.isFinite(upper)) yield 0;
                if (actual.isNumber())
                    yield actual.asDouble() >= lower && actual.asDouble() <= upper ? 1 : 0;
                if (!actual.isArray()
                        || actual.size() != 2
                        || !actual.get(0).isNumber()
                        || !actual.get(1).isNumber()) yield 0;
                if (!Double.isFinite(actual.get(0).asDouble())
                        || !Double.isFinite(actual.get(1).asDouble())) yield 0;
                yield overlap(lower, upper, actual.get(0).asDouble(), actual.get(1).asDouble());
            }
            default -> Objects.equals(wanted, actual) ? 1 : 0;
        };
    }
}
