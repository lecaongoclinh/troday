package com.troday.api.dto.account;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public final class OccupantInvitation {
    private OccupantInvitation() {}

    public record Search(@NotNull @Size(max = 150) String query) {}

    public record EmailInvite(
            @Email @NotBlank @Size(max = 150) String email,
            @NotNull LocalDate plannedMoveInDate,
            @Size(max = 2000) String message,
            @AssertTrue boolean representativeConsent) {}

    public record Claim(@NotNull @Pattern(regexp = "[A-Za-z0-9_-]{43}") String token) {}

    public record Candidate(Long id, String fullName, String maskedContact) {}
}
