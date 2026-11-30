package com.troday.api.service;

import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
class RoomVectors {
    static final int BATCH_SIZE = 16;
    private static final String TEXT_VERSION = "room-passage-v1";
    record Candidate(long id, LocalDateTime published, String text, String sourceHash, float[] cached) {}
    record Ranked(Candidate candidate, Double score) {}

    private final DomainSupport domain;
    private final InferenceClient inference;

    RoomVectors(DomainSupport domain, InferenceClient inference) {
        this.domain = domain;
        this.inference = inference;
    }

    boolean enabled() {
        return inference.enabled();
    }

    static String clean(String raw) {
        if (raw == null) return "";
        return Normalizer.normalize(HtmlUtils.htmlUnescape(raw).replaceAll("(?s)<[^>]+>", " "), Normalizer.Form.NFC)
            .replaceAll("[\\p{Z}\\s\\p{Cc}]+", " ").strip();
    }

    static String sha256(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    static String passage(String title, String address, String location, String province, String locality,
                          String area, String rent, String capacity, List<String> amenities, String content) {
        List<String> parts = new ArrayList<>();
        label(parts, "Tiêu đề", title, "");
        label(parts, "Địa chỉ", address, "");
        label(parts, "Khu vực", location, "");
        label(parts, "Mã tỉnh/thành", province, "");
        label(parts, "Mã địa bàn", locality, "");
        label(parts, "Diện tích", area, " m²");
        label(parts, "Giá thuê", rent, " đồng/tháng");
        label(parts, "Sức chứa", capacity, " người");
        label(parts, "Tiện ích", String.join(", ", amenities.stream().map(RoomVectors::clean).filter(s -> !s.isBlank()).sorted().toList()), "");
        label(parts, "Mô tả", content, "");
        return String.join(". ", parts);
    }

    private static void label(List<String> parts, String label, String raw, String unit) {
        String value = clean(raw);
        if (!value.isBlank()) parts.add(label + ": " + value + unit);
    }

    static Candidate candidate(long id, LocalDateTime published, String passage,
                               String cachedHash, int dimension, byte[] cached) {
        String hash = sha256(TEXT_VERSION + "\n" + passage);
        float[] vector = hash.equals(cachedHash) && dimension == InferenceClient.DIMENSION ? decode(cached) : null;
        int end = passage.offsetByCodePoints(0, Math.min(passage.codePointCount(0, passage.length()), 5500));
        return new Candidate(id, published, "passage: " + passage.substring(0, end), hash, vector);
    }

    private static float[] decode(byte[] bytes) {
        if (bytes == null || bytes.length != Float.BYTES * InferenceClient.DIMENSION) return null;
        ByteBuffer buffer = ByteBuffer.wrap(bytes);
        float[] vector = new float[InferenceClient.DIMENSION];
        double norm = 0;
        for (int i = 0; i < vector.length; i++) {
            vector[i] = buffer.getFloat();
            norm += (double) vector[i] * vector[i];
        }
        return Double.isFinite(norm) && Math.abs(norm - 1) <= 0.01 ? vector : null;
    }

    Optional<List<Ranked>> rank(String query, List<Candidate> rooms) {
        if (!enabled()) return Optional.empty();
        List<Candidate> missing = rooms.stream().filter(room -> room.cached() == null).toList();
        if (missing.size() > BATCH_SIZE) return Optional.empty();
        List<String> texts = new ArrayList<>();
        texts.add("query: " + query);
        missing.forEach(room -> texts.add(room.text()));
        var result = inference.embed(texts);
        if (result.isEmpty()) return Optional.empty();
        var vectors = result.get();
        Map<Long, float[]> filled = new HashMap<>();
        for (int i = 0; i < missing.size(); i++) {
            var candidate = missing.get(i);
            var vector = vectors.get(i + 1);
            save(candidate, vector);
            filled.put(candidate.id(), vector);
        }
        return Optional.of(rooms.stream().map(room -> new Ranked(room,
            cosine(vectors.get(0), room.cached() != null ? room.cached() : filled.get(room.id()))))
            .sorted(Comparator.comparing(Ranked::score).reversed()
                .thenComparing(row -> row.candidate().published(), Comparator.reverseOrder())
                .thenComparing(row -> row.candidate().id(), Comparator.reverseOrder()))
            .toList());
    }

    void warm(List<Candidate> page) {
        List<Candidate> missing = page.stream().filter(room -> room.cached() == null).toList();
        if (missing.isEmpty()) return;
        inference.embed(missing.stream().map(Candidate::text).toList()).ifPresent(vectors -> {
            for (int i = 0; i < missing.size(); i++) save(missing.get(i), vectors.get(i));
        });
    }

    private void save(Candidate room, float[] vector) {
        ByteBuffer bytes = ByteBuffer.allocate(Float.BYTES * vector.length);
        for (float value : vector) bytes.putFloat(value);
        domain.jdbc.update("""
            INSERT INTO post_embeddings (post_id,model_version,source_hash,dimension,embedding)
            SELECT id,?,?,?,? FROM posts WHERE id=?
            ON DUPLICATE KEY UPDATE source_hash=VALUES(source_hash),dimension=VALUES(dimension),
                embedding=VALUES(embedding),updated_at=UTC_TIMESTAMP(6)
            """, InferenceClient.EMBEDDING_VERSION, room.sourceHash(), vector.length, bytes.array(), room.id());
    }

    private static double cosine(float[] a, float[] b) {
        double dot = 0;
        for (int i = 0; i < a.length; i++) dot += (double) a[i] * b[i];
        return Math.max(-1, Math.min(1, dot));
    }
}
