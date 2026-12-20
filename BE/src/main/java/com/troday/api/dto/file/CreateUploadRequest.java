package com.troday.api.dto.file;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateUploadRequest(
        @NotBlank String purpose,
        @NotBlank @Size(max = 255) String originalName,
        @NotBlank String mimeType,
        @NotNull @Positive @Max(20_000_000) Long sizeBytes,
        @NotBlank @Pattern(regexp = "[a-fA-F0-9]{64}") String sha256) {}
