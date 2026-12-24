package com.troday.api.config;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.cfg.JsonNodeFeature;
import com.fasterxml.jackson.datatype.jsr310.ser.LocalDateTimeSerializer;
import com.troday.api.web.OperationContextResolver;
import com.troday.api.web.WebParameters;

import jakarta.servlet.http.*;

import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.*;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.*;

import java.time.format.DateTimeFormatter;
import java.util.List;

@Configuration
public class WebConfiguration implements WebMvcConfigurer {
    private final OperationContextResolver contexts;

    public WebConfiguration(OperationContextResolver contexts) {
        this.contexts = contexts;
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(contexts);
    }

    // CORS is registered once in config.WebConfig; keep request metadata and UTC serialization
    // here.
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(
                        new HandlerInterceptor() {
                            public boolean preHandle(
                                    HttpServletRequest r, HttpServletResponse s, Object handler) {

                                if ("GET".equals(r.getMethod())) {
                                    WebParameters.positive(r, "page", 1, Integer.MAX_VALUE);
                                    WebParameters.positive(r, "pageSize", 20, 100);
                                }
                                return true;
                            }
                        })
                .addPathPatterns("/api/v1/**");
    }

    @Bean
    Jackson2ObjectMapperBuilderCustomizer apiValues() {
        return builder ->
                builder.featuresToDisable(DeserializationFeature.ACCEPT_FLOAT_AS_INT)
                        .featuresToEnable(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS)
                        // Preserve plain tariff values such as 3500.00 in contract snapshots.
                        .postConfigurer(mapper -> mapper.configure(JsonNodeFeature.STRIP_TRAILING_BIGDECIMAL_ZEROES, false))
                        .serializers(new LocalDateTimeSerializer(
                                DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm:ss.SSSSSS'Z'")));
    }
}
