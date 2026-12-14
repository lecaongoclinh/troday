package com.troday.api.dto.account;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record VerificationRequest(
        @NotBlank String identityNumber, @NotNull @Positive Long identityFileId) {}
