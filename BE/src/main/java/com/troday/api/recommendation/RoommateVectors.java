package com.troday.api.recommendation;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.catalog.RoommateAreas;
import com.troday.api.entity.RoommateProfile;
import com.troday.api.integration.ai.InferenceClient;
import com.troday.api.repository.projection.RoommateFeaturesData.Preference;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Component
public class RoommateVectors {
    static final String STRUCTURED_VERSION = "roommate-structured-v1";
    private static final String TEXT_VERSION = "roommate-text-v1";

    public record Vector(Map<String, Double> values, String text) {}

    public record ProfileVectors(Vector query, Vector passage) {}

    public record Similarities(String version, List<Double> scores) {}

    private final InferenceClient inference;
    private final Map<String, float[]> cache =
            new LinkedHashMap<>(128, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, float[]> eldest) {
                    return size() > 1024;
                }
            };

    public RoommateVectors(InferenceClient inference) {
        this.inference = inference;
    }

    public static ProfileVectors profile(
            RoommateProfile profile, Map<Long, Preference> criteria, String gender) {
        return new ProfileVectors(
                vector(profile, criteria, profile.getPreferredGender(), true),
                vector(profile, criteria, gender, false));
    }

    public Similarities compare(ProfileVectors viewer, List<ProfileVectors> candidates) {
        if (inference.enabled() && !candidates.isEmpty()) {
            var texts = new LinkedHashSet<String>();
            texts.add(viewer.query().text());
            texts.add(viewer.passage().text());
            candidates.forEach(
                    profile -> {
                        texts.add(profile.query().text());
                        texts.add(profile.passage().text());
                    });
            Map<String, float[]> vectors = embeddings(List.copyOf(texts));
            if (!vectors.isEmpty()) {
                List<Double> scores =
                        candidates.stream()
                                .map(
                                        candidate ->
                                                (cosine(
                                                                        vectors.get(
                                                                                viewer.query()
                                                                                        .text()),
                                                                        vectors.get(
                                                                                candidate
                                                                                        .passage()
                                                                                        .text()))
                                                                + cosine(
                                                                        vectors.get(
                                                                                candidate
                                                                                        .query()
                                                                                        .text()),
                                                                        vectors.get(
                                                                                viewer.passage()
                                                                                        .text())))
                                                        / 2)
                                .toList();
                return new Similarities(
                        InferenceClient.EMBEDDING_VERSION + ":" + TEXT_VERSION, scores);
            }
        }
        return new Similarities(
                STRUCTURED_VERSION,
                candidates.stream().map(candidate -> structured(viewer, candidate)).toList());
    }

    private Map<String, float[]> embeddings(List<String> texts) {
        Map<String, float[]> vectors = new LinkedHashMap<>();
        synchronized (cache) {
            for (String text : texts) {
                float[] found = cache.get(text);
                if (found != null) vectors.put(text, found);
            }
        }
        List<String> missing = texts.stream().filter(text -> !vectors.containsKey(text)).toList();
        for (int start = 0; start < missing.size(); start += RoomVectors.BATCH_SIZE) {
            List<String> batch =
                    missing.subList(
                            start, Math.min(start + RoomVectors.BATCH_SIZE, missing.size()));
            var inferred = inference.embed(batch);
            if (inferred.isEmpty()) return Map.of();
            for (int i = 0; i < batch.size(); i++) vectors.put(batch.get(i), inferred.get().get(i));
            synchronized (cache) {
                for (String text : batch) cache.put(text, vectors.get(text));
            }
        }
        return vectors;
    }

    public static double structured(ProfileVectors a, ProfileVectors b) {
        return (cosine(a.query().values(), b.passage().values())
                        + cosine(b.query().values(), a.passage().values()))
                / 2;
    }

    private static Vector vector(
            RoommateProfile profile, Map<Long, Preference> criteria, String gender, boolean query) {
        Map<String, Double> values = new LinkedHashMap<>();
        List<String> text = new ArrayList<>();
        var area = RoommateAreas.BY_CODE.get(profile.getPreferredAreaCode());
        if (area != null) {
            values.put("khu-vuc:" + area.code(), 2.0);
            values.put("tinh-thanh:" + area.provinceCode(), 2.0);
            text.add("Khu vực ở ghép " + area.label());
        }
        if (profile.getBudgetMin() != null && profile.getBudgetMax() != null) {
            long min = Math.round(6 * Math.log1p(profile.getBudgetMin().doubleValue() / 500_000));
            long max = Math.round(6 * Math.log1p(profile.getBudgetMax().doubleValue() / 500_000));
            for (long bucket = min; bucket <= max; bucket++) {
                values.put("ngan-sach:" + bucket, 2 / Math.sqrt(max - min + 1));
            }
            text.add(
                    "Ngân sách "
                            + profile.getBudgetMin().stripTrailingZeros().toPlainString()
                            + " đến "
                            + profile.getBudgetMax().stripTrailingZeros().toPlainString()
                            + " đồng mỗi người mỗi tháng");
        }
        if (profile.getAvailableFrom() != null) {
            long week = Math.floorDiv(profile.getAvailableFrom().toEpochDay(), 7);
            values.put("tuan:" + week, 1.0);
            values.put("tuan:" + (week - 1), 0.5);
            values.put("tuan:" + (week + 1), 0.5);
            text.add("Có thể ở ghép từ " + profile.getAvailableFrom());
        }
        String genderCode = gender == null ? "" : gender.strip().toUpperCase(Locale.ROOT);
        String genderLabel =
                switch (genderCode) {
                    case "FEMALE" -> "nữ";
                    case "MALE" -> "nam";
                    case "NON_BINARY" -> "phi nhị nguyên";
                    default -> "";
                };
        if (!genderLabel.isEmpty()) {
            values.put("gioi-tinh:" + genderCode, 1.0);
            text.add("Giới tính bạn ở ghép " + genderLabel);
        }
        boolean searching = "NO_ACCOMMODATION".equals(profile.getHousingStatus());
        if (query) {
            values.put("cung-tim-phong", 1.0);
            if (searching) values.put("co-cho-o", 1.0);
            text.add(searching ? "Cùng tìm phòng hoặc vào ở cùng" : "Cần bạn đang tìm chỗ ở");
        } else {
            values.put(searching ? "cung-tim-phong" : "co-cho-o", 1.0);
            text.add(searching ? "Đang tìm chỗ ở" : "Có chỗ ở để chia sẻ");
        }
        for (var criterion : criteria.entrySet()) {
            var preference = criterion.getValue();
            JsonNode value = query ? preference.preferred() : preference.self();
            if (value == null || value.isNull() || (query && preference.importance() == 0))
                continue;
            String key = "sinh-hoat:" + criterion.getKey() + ":";
            double weight = query ? 0.5 + preference.importance() / 5.0 : 1;
            if (value.isNumber()) {
                long level = Math.round(value.asDouble());
                values.put(key + level, weight);
                values.put(key + (level - 1), weight / 2);
                values.put(key + (level + 1), weight / 2);
            } else {
                values.put(key + value, weight);
            }
            String description =
                    value.isBoolean()
                            ? (value.booleanValue() ? "Có" : "Không")
                            : value.isValueNode() ? value.asText() : value.toString();
            text.add(RoomVectors.clean(preference.name()) + " " + RoomVectors.clean(description));
        }
        String passage = String.join(". ", text);
        int length = Math.min(passage.codePointCount(0, passage.length()), 5500);
        return new Vector(
                values,
                (query ? "query: " : "passage: ")
                        + passage.substring(0, passage.offsetByCodePoints(0, length)));
    }

    private static double cosine(Map<String, Double> a, Map<String, Double> b) {
        double dot =
                a.entrySet().stream()
                        .mapToDouble(
                                entry -> entry.getValue() * b.getOrDefault(entry.getKey(), 0.0))
                        .sum();
        double length =
                Math.sqrt(
                        a.values().stream().mapToDouble(value -> value * value).sum()
                                * b.values().stream().mapToDouble(value -> value * value).sum());
        return length == 0 ? 0 : Math.min(1, dot / length);
    }

    private static double cosine(float[] a, float[] b) {
        double dot = 0;
        for (int i = 0; i < a.length; i++) dot += (double) a[i] * b[i];
        return Math.max(-1, Math.min(1, dot));
    }
}
