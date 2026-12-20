package com.troday.api.job;

import com.troday.api.service.ExpiryService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ExpiryWorker {
    private final ExpiryService expiry;
    private final boolean enabled;

    public ExpiryWorker(
            ExpiryService expiry, @Value("${troday.jobs.enabled:true}") boolean enabled) {
        this.expiry = expiry;
        this.enabled = enabled;
    }

    @Scheduled(fixedDelayString = "${troday.jobs.interval-ms:60000}", initialDelay = 60000)
    public void expire() {
        if (enabled) expiry.expire();
    }
}
