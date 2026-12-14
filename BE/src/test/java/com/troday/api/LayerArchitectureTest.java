package com.troday.api;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * These constraints protect the boundaries changed by the refactor. No application or database is
 * started.
 */
class LayerArchitectureTest {
    private static final Path SOURCE = Path.of("src/main/java/com/troday/api");

    @Test
    void servicesDoNotDependOnHttpOrExecuteSql() throws Exception {
        assertNoReferences(
                "service",
                List.of(
                        "jakarta.servlet",
                        "org.springframework.http",
                        "org.springframework.web",
                        "com.troday.api.web",
                        "com.troday.api.controller",
                        "org.springframework.jdbc",
                        "jakarta.persistence.EntityManager",
                        "ApiResponseDto"));
        assertNoSql("service");
    }

    @Test
    void persistenceDoesNotDependOnTheApplicationOrWebAdapters() throws Exception {
        assertNoReferences(
                "repository",
                List.of(
                        "com.troday.api.service",
                        "com.troday.api.controller",
                        "com.troday.api.web",
                        "com.troday.api.security",
                        "com.troday.api.integration",
                        "jakarta.servlet",
                        "org.springframework.http",
                        "org.springframework.web"));
    }

    @Test
    void controllersAndWebAdaptersDoNotBypassServicesToExecuteQueries() throws Exception {
        for (String directory : List.of("controller", "web")) {
            assertNoReferences(
                    directory,
                    List.of(
                            "com.troday.api.repository",
                            "org.springframework.jdbc",
                            "jakarta.persistence.EntityManager"));
            assertNoSql(directory);
        }
    }

    @Test
    void dependenciesUseConstructorInjection() throws Exception {
        for (String directory :
                List.of(
                        "controller",
                        "service",
                        "repository",
                        "integration",
                        "job",
                        "recommendation"))
            assertNoReferences(
                    directory,
                    List.of(
                            "@Autowired",
                            "@org.springframework.beans.factory.annotation.Autowired"));
    }

    private void assertNoReferences(String directory, List<String> forbidden) throws Exception {
        List<String> violations = new ArrayList<>();
        try (var files = Files.walk(SOURCE.resolve(directory))) {
            for (Path file : files.filter(path -> path.toString().endsWith(".java")).toList()) {
                String source = Files.readString(file);
                for (String reference : forbidden)
                    if (source.contains(reference)) violations.add(file + " -> " + reference);
            }
        }
        assertThat(violations).as("Dependency violations").isEmpty();
    }

    private void assertNoSql(String directory) throws Exception {
        Pattern sql =
                Pattern.compile(
                        "(?i)(?:\"|\"\"\")\\s*(?:SELECT\\s|INSERT\\s+INTO\\s|INSERT\\s+IGNORE\\s|UPDATE\\s+\\w+\\s+SET|DELETE\\s+FROM\\s|FROM\\s+\\w+\\s)");
        List<String> violations = new ArrayList<>();
        try (var files = Files.walk(SOURCE.resolve(directory))) {
            for (Path file : files.filter(path -> path.toString().endsWith(".java")).toList())
                if (sql.matcher(Files.readString(file)).find()) violations.add(file.toString());
        }
        assertThat(violations).as("SQL belongs to repositories").isEmpty();
    }
}
