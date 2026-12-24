package com.troday.api.integration.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.dto.ai.ModelVersions;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
public class InferenceClient {
    public static final int DIMENSION = 384;
    public static final String EMBEDDING_VERSION = ModelVersions.ROOM_EMBEDDING;
    public static final String FEATURE_VERSION = "roommate-pair-v2";

    public record Scores(String version, List<Double> values) {}

    private final ObjectMapper mapper;
    private final String baseUrl;
    private final HttpClient http =
            HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(1)).build();

    public InferenceClient(ObjectMapper mapper, @Value("${troday.ai.url:}") String baseUrl) {
        this.mapper = mapper;
        this.baseUrl = baseUrl.strip().replaceAll("/+$", "");
    }

    public boolean enabled() {
        return !baseUrl.isBlank();
    }

    public Optional<List<float[]>> embed(List<String> texts) {
        return request("/embed", Map.of("texts", texts))
                .flatMap(
                        response -> {
                            var rows = response.path("vectors");
                            if (!EMBEDDING_VERSION.equals(response.path("modelVersion").asText())
                                    || !rows.isArray()
                                    || rows.size() != texts.size()) return Optional.empty();
                            List<float[]> vectors = new ArrayList<>();
                            for (JsonNode row : rows) {
                                if (!row.isArray() || row.size() != DIMENSION)
                                    return Optional.empty();
                                float[] vector = new float[DIMENSION];
                                double norm = 0;
                                for (int i = 0; i < DIMENSION; i++) {
                                    var value = row.get(i);
                                    if (!value.isNumber() || !Float.isFinite(value.floatValue()))
                                        return Optional.empty();
                                    vector[i] = value.floatValue();
                                    norm += (double) vector[i] * vector[i];
                                }
                                if (Math.abs(norm - 1) > 0.01) return Optional.empty();
                                vectors.add(vector);
                            }
                            return Optional.of(vectors);
                        });
    }

    public Optional<Scores> scoreRoommates(List<double[]> rows) {
        if (!enabled() || rows.isEmpty()) return Optional.empty();
        var health = request("/health", null);
        if (health.isEmpty()
                || !FEATURE_VERSION.equals(health.get().path("roommateFeatureVersion").asText()))
            return Optional.empty();
        String version = health.get().path("roommateModelVersion").asText();
        if (!version.matches("logistic-[A-Za-z0-9][A-Za-z0-9_.-]*")) return Optional.empty();
        List<Double> scores = new ArrayList<>();
        for (int start = 0; start < rows.size(); start += 256) {
            var batch = rows.subList(start, Math.min(start + 256, rows.size()));
            var response =
                    request(
                            "/roommates/score",
                            Map.of("featureVersion", FEATURE_VERSION, "features", batch));
            if (response.isEmpty()) return Optional.empty();
            String current = response.get().path("modelVersion").asText();
            var values = response.get().path("scores");
            if (!version.equals(current)
                    || !values.isArray()
                    || values.size() != batch.size()) return Optional.empty();
            for (JsonNode value : values) {
                double score = value.asDouble(-1);
                if (!value.isNumber() || !Double.isFinite(score) || score < 0 || score > 1)
                    return Optional.empty();
                scores.add(score);
            }
        }
        return Optional.of(new Scores(version, scores));
    }

    private Optional<JsonNode> request(String path, Object body) {
        if (!enabled()) return Optional.empty();
        try {
            var builder = HttpRequest.newBuilder(URI.create(baseUrl + path))
                    .timeout(Duration.ofSeconds(body == null ? 2 : 8));
            if (body != null) {
                builder.header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofByteArray(mapper.writeValueAsBytes(body)));
            }
            HttpRequest request = builder.build();
            var response = http.send(request, HttpResponse.BodyHandlers.ofByteArray());
            return response.statusCode() == 200
                    ? Optional.ofNullable(mapper.readTree(response.body()))
                    : Optional.empty();
        } catch (IOException | IllegalArgumentException e) {
            return Optional.empty();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }
}
