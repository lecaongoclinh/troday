package com.troday.api.job;

import com.troday.api.service.PostService;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class RoomVectorIndexJob {
    private final PostService posts;

    public RoomVectorIndexJob(PostService posts) {
        this.posts = posts;
    }

    @Scheduled(fixedDelayString = "${troday.ai.index-interval-ms:15000}", initialDelay = 2000)
    public void index() {
        posts.indexRoomVectors();
    }
}
