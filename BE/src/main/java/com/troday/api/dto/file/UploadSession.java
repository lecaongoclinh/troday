package com.troday.api.dto.file;

import java.time.LocalDateTime;

public record UploadSession(
        Long fileId, String status, LocalDateTime expiresAt, String mimeType, String sha256) {}
