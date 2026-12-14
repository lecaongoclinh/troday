package com.troday.api.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.List;

@Configuration
public class WebConfig {
    private final String[] origins;

    public WebConfig(
            @Value(
                            "${troday.cors.origins:${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173,http://localhost:8082,http://127.0.0.1:8082}}")
                    String[] origins) {
        this.origins = origins;
    }

    @Bean
    public FilterRegistrationBean<CorsFilter> apiCorsFilter() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origins));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(
                List.of(
                        "Authorization",
                        "Content-Type",
                        "Accept",
                        "Refresh-Token",
                        "Idempotency-Key",
                        "If-Match",
                        "If-None-Match",
                        "X-File-SHA256",
                        "Last-Event-ID"));
        cors.setExposedHeaders(
                List.of("X-Request-Id", "ETag", "Idempotency-Replayed", "Content-Disposition"));
        cors.setAllowCredentials(false);
        cors.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/**", cors);
        FilterRegistrationBean<CorsFilter> registration =
                new FilterRegistrationBean<>(new CorsFilter(source));
        registration.addUrlPatterns("/api/v1/*");
        // IdempotencyFilter can return a replay or validation error before MVC dispatch.
        registration.setOrder(Ordered.HIGHEST_PRECEDENCE);
        return registration;
    }
}
