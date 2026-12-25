package com.troday.api.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.web.realtime.ChatSessions;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.converter.MessageConverter;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.web.socket.config.annotation.*;

import java.util.List;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final ChatSessions sessions;
    private final String[] origins;
    private final ObjectMapper mapper;
    private final TaskScheduler scheduler;

    public WebSocketConfig(ChatSessions sessions, @Value("${troday.cors.origins}") String[] origins,
            ObjectMapper mapper, @Lazy @Qualifier("messageBrokerTaskScheduler") TaskScheduler scheduler) {
        this.sessions = sessions;
        this.origins = origins;
        this.mapper = mapper;
        this.scheduler = scheduler;
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.setPreserveReceiveOrder(true);
        registry.addEndpoint("/api/v1/ws").setAllowedOrigins(origins);
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.setApplicationDestinationPrefixes("/app");
        registry.setPreservePublishOrder(true);
        registry.enableSimpleBroker("/queue").setTaskScheduler(scheduler)
                .setHeartbeatValue(new long[] {15000, 15000});
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(sessions);
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registration) {
        registration.addDecoratorFactory(sessions).setTimeToFirstMessage(10000);
    }

    @Override
    public boolean configureMessageConverters(List<MessageConverter> converters) {
        var json = new MappingJackson2MessageConverter();
        json.setObjectMapper(mapper);
        converters.add(json);
        return true;
    }
}
