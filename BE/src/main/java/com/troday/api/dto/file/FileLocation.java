package com.troday.api.dto.file;

/** A resource reference; URL construction belongs to the HTTP representation. */
public record FileLocation(Long fileId, String externalUrl) {}
