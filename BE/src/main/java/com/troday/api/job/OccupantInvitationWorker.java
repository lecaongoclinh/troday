package com.troday.api.job;

import com.troday.api.service.OccupantInvitationService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class OccupantInvitationWorker {
    private final OccupantInvitationService invitations;

    public OccupantInvitationWorker(OccupantInvitationService invitations) {
        this.invitations = invitations;
    }

    @Scheduled(fixedDelay = 3000, initialDelay = 3000)
    public void sendQueued() {
        invitations.deliverNext();
    }

    @Scheduled(fixedDelay = 60000, initialDelay = 10000)
    public void expireDue() {
        invitations.expireDue();
    }
}
