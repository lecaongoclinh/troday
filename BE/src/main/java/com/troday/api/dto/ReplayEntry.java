package com.troday.api.dto;

public record ReplayEntry(String payloadHash, boolean completed, int status, byte[] body) {}
