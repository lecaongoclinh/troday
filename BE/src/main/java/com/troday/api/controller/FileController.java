package com.troday.api.controller;

import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.file.CreateUploadRequest;
import com.troday.api.service.FileService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.io.FileSystemResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class FileController {
    private final FileService service;

    public FileController(FileService s) {
        service = s;
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(value = "/files/upload-sessions", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> uploadSession(
            OperationContext r, @jakarta.validation.Valid @RequestBody CreateUploadRequest b) {
        var session = service.createUploadSession(r, b);
        return ApiResponseDto.ok(
                "/api/v1/files/upload-sessions",
                "POST",
                Map.of(
                        "fileId",
                        session.fileId(),
                        "status",
                        session.status(),
                        "uploadUrl",
                        "/api/v1/files/" + session.fileId() + "/content",
                        "expiresAt",
                        session.expiresAt(),
                        "requiredHeaders",
                        Map.of(
                                "Content-Type",
                                session.mimeType(),
                                "X-File-SHA256",
                                session.sha256())));
    }

    @PostMapping(value = "/files/{fileId}/complete", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> complete(OperationContext r, @PathVariable("fileId") Long fileId)
            throws IOException {
        return ApiResponseDto.ok(
                "/api/v1/files/{fileId}/complete", "POST", service.complete(r, fileId));
    }

    @PutMapping("/files/{fileId}/content")
    public ResponseEntity<Void> upload(
            OperationContext r, HttpServletRequest request, @PathVariable("fileId") Long fileId)
            throws IOException {
        service.upload(r, fileId, request.getInputStream().readNBytes(20_000_001));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/files/{fileId}/content")
    public ResponseEntity<FileSystemResource> content(
            OperationContext r, @PathVariable("fileId") Long fileId) {
        var download = service.content(r, fileId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.mimeType()))
                .header("X-Content-Type-Options", "nosniff")
                .header("Cache-Control", "private, no-store")
                .header(
                        "Content-Disposition",
                        ContentDisposition.inline()
                                .filename(download.originalName(), StandardCharsets.UTF_8)
                                .build()
                                .toString())
                .body(new FileSystemResource(download.path()));
    }

    @GetMapping(value = "/files/{fileId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> metadata(OperationContext r, @PathVariable("fileId") Long fileId) {
        return ApiResponseDto.ok("/api/v1/files/{fileId}", "GET", service.metadata(r, fileId));
    }

    @PostMapping(
            value = "/files/{fileId}/download-links",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> downloadLink(OperationContext r, @PathVariable("fileId") Long fileId) {
        var link = service.downloadLink(r, fileId);
        return ApiResponseDto.ok(
                "/api/v1/files/" + fileId + "/download-links",
                "POST",
                Map.of(
                        "downloadUrl",
                        "/api/v1/files/"
                                + fileId
                                + "/content?expires="
                                + link.expiresAt().getEpochSecond()
                                + "&token="
                                + link.signature(),
                        "expiresAt",
                        link.expiresAt()));
    }

    @DeleteMapping(value = "/files/{fileId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> delete(OperationContext r, @PathVariable("fileId") Long fileId) {
        return ApiResponseDto.ok("/api/v1/files/{fileId}", "DELETE", service.delete(r, fileId));
    }
}
