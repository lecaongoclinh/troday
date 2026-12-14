package com.troday.api.realtime;

/** Application-facing event port. The web adapter owns subscriptions and SSE emitters. */
public interface RealtimePublisher {
    void publish(Long user, String event, String id, Object value);
}
