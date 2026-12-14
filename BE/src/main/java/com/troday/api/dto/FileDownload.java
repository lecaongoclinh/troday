package com.troday.api.dto;

import java.nio.file.Path;

public record FileDownload(Path path, String mimeType, String originalName) {}
