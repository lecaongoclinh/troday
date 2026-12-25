package com.troday.api.controller;

import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.account.OccupantInvitation.*;
import com.troday.api.service.OccupantInvitationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class OccupantInvitationController {
    private final OccupantInvitationService invitations;

    public OccupantInvitationController(OccupantInvitationService invitations) {
        this.invitations = invitations;
    }

    @PostMapping("/contracts/{contractId}/join-candidates/search")
    public ApiResponseDto<?> search(OperationContext r, @PathVariable Long contractId,
                                    @Valid @RequestBody Search body) {
        return ApiResponseDto.ok("/api/v1/contracts/{contractId}/join-candidates/search", "POST",
                invitations.search(r.actor().requireUserId(), contractId, body.query().strip()));
    }

    @GetMapping("/contracts/{contractId}/occupant-email-invitations")
    public ApiResponseDto<?> list(OperationContext r, @PathVariable Long contractId) {
        return ApiResponseDto.ok("/api/v1/contracts/{contractId}/occupant-email-invitations", "GET",
                invitations.list(r.actor().requireUserId(), contractId));
    }

    @PostMapping("/contracts/{contractId}/occupant-email-invitations")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ApiResponseDto<?> send(OperationContext r, @PathVariable Long contractId,
                                  @Valid @RequestBody EmailInvite body) {
        return ApiResponseDto.ok("/api/v1/contracts/{contractId}/occupant-email-invitations", "POST",
                invitations.create(r.actor().requireUserId(), contractId, body));
    }

    @PostMapping("/occupant-email-invitations/{id}/resend")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ApiResponseDto<?> resend(OperationContext r, @PathVariable Long id) {
        return ApiResponseDto.ok("/api/v1/occupant-email-invitations/{id}/resend", "POST",
                invitations.manage(r.actor().requireUserId(), id, true));
    }

    @PostMapping("/occupant-email-invitations/{id}/cancel")
    public ApiResponseDto<?> cancel(OperationContext r, @PathVariable Long id) {
        return ApiResponseDto.ok("/api/v1/occupant-email-invitations/{id}/cancel", "POST",
                invitations.manage(r.actor().requireUserId(), id, false));
    }

    @PostMapping("/occupant-email-invitations/claim")
    public ApiResponseDto<?> claim(OperationContext r, @Valid @RequestBody Claim body) {
        return ApiResponseDto.ok("/api/v1/occupant-email-invitations/claim", "POST",
                invitations.claim(r.actor().requireUserId(), body.token()));
    }
}
