package com.troday.api.dto.account;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record VerificationRequest(
        @NotBlank @Size(max = 30) String identityNumber, @NotNull @Positive Long identityFileId) {}
