package com.troday.api;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@org.springframework.scheduling.annotation.EnableScheduling
@SpringBootApplication
public class TrodayApplication {
    public static void main(String[] args) {
        loadDotEnv();
        SpringApplication.run(TrodayApplication.class, args);
    }

    /**
     * Load the local BE/.env before Spring resolves ${DB_*} placeholders.
     * This also works when the IDE starts the app from the repository root.
     */
    private static void loadDotEnv() {
        Path workingDirectory = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        List<Path> candidates = List.of(
                workingDirectory.resolve(".env"),
                workingDirectory.resolve("BE/.env"),
                workingDirectory.resolve("troday/BE/.env"));

        Path envFile = candidates.stream()
                .filter(Files::isRegularFile)
                .findFirst()
                .orElse(null);
        if (envFile == null) {
            return;
        }

        try (Stream<String> lines = Files.lines(envFile, StandardCharsets.UTF_8)) {
            lines.map(String::trim)
                    .filter(line -> !line.isEmpty() && !line.startsWith("#"))
                    .forEach(line -> {
                        int separator = line.indexOf('=');
                        if (separator <= 0) {
                            return;
                        }
                        String key = line.substring(0, separator).trim();
                        String value = line.substring(separator + 1).trim();
                        if (!key.isEmpty() && System.getProperty(key) == null) {
                            System.setProperty(key, value);
                        }
                    });
        } catch (IOException exception) {
            throw new IllegalStateException("Không thể đọc file cấu hình " + envFile, exception);
        }
    }
}
