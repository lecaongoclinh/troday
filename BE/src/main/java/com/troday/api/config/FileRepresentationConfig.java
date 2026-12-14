package com.troday.api.config;

import com.troday.api.web.FileLocationSerializer;

import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FileRepresentationConfig {
    @Bean
    Jackson2ObjectMapperBuilderCustomizer fileLocationSerializer() {
        return builder -> builder.serializers(new FileLocationSerializer());
    }
}
