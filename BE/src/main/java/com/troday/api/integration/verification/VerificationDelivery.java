package com.troday.api.integration.verification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Development inbox is opt-in. Production must configure an actual delivery adapter. */
@Component
public class VerificationDelivery {
    @Value("${troday.verification.local-inbox:}")
    private String inbox;

    @Value("${troday.verification.delivery-url:}")
    private String deliveryUrl;

    @Value("${troday.verification.delivery-token:}")
    private String deliveryToken;

    private final ObjectMapper mapper;

    public VerificationDelivery(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public void deliver(Long user, String target, String purpose, String code) {
        if (!deliveryUrl.isBlank()) {
            try {
                var uri = URI.create(deliveryUrl);
                if (!"https".equals(uri.getScheme())
                        && !("http".equals(uri.getScheme())
                                && Set.of("localhost", "127.0.0.1").contains(uri.getHost())))
                    throw new IllegalArgumentException();
                var builder =
                        HttpRequest.newBuilder(uri)
                                .timeout(Duration.ofSeconds(10))
                                .header("Content-Type", "application/json");
                if (!deliveryToken.isBlank())
                    builder.header("Authorization", "Bearer " + deliveryToken);
                var request =
                        builder.POST(
                                        BodyPublishers.ofString(
                                                mapper.writeValueAsString(
                                                        Map.of(
                                                                "userId", user, "target", target,
                                                                "purpose", purpose, "code", code))))
                                .build();
                var response =
                        HttpClient.newBuilder()
                                .connectTimeout(Duration.ofSeconds(5))
                                .build()
                                .send(request, BodyHandlers.discarding());
                if (response.statusCode() < 200 || response.statusCode() > 299)
                    throw new IOException();
                return;
            } catch (Exception e) {
                if (e instanceof InterruptedException) Thread.currentThread().interrupt();
                throw new DomainException(Failure.UNAVAILABLE, "Không gửi được mã xác minh");
            }
        }
        if (inbox.isBlank())
            throw new DomainException(Failure.UNAVAILABLE, "Chưa cấu hình dịch vụ gửi mã xác minh");
        try {
            Path folder = Path.of(inbox).toAbsolutePath().normalize();
            Files.createDirectories(folder);
            Files.writeString(
                    folder.resolve(UUID.randomUUID() + ".txt"),
                    "userId="
                            + user
                            + "\ntarget="
                            + target
                            + "\npurpose="
                            + purpose
                            + "\ncode="
                            + code,
                    StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE_NEW);
        } catch (IOException e) {
            throw new DomainException(Failure.UNAVAILABLE, "Không gửi được mã xác minh");
        }
    }
}
