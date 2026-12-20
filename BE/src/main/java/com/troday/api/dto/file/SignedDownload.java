package com.troday.api.dto.file;

import java.time.Instant;

public record SignedDownload(Long fileId, String signature, Instant expiresAt) {}
