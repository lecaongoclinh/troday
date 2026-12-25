package com.troday.api.realtime;

/** The web adapter routes notifications to SSE and private chat events to STOMP. */
public interface RealtimePublisher {
    void publish(Long user, String event, String id, Object value);
}
