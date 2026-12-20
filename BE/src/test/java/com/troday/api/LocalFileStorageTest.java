package com.troday.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.troday.api.exception.DomainException;
import com.troday.api.storage.LocalFileStorage;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;

class LocalFileStorageTest {
    @TempDir Path root;

    @Test
    void uploadIsVerifiedAndStoredWithinItsRoot() throws Exception {
        var storage = new LocalFileStorage(root.toString(), "test-key");
        byte[] content = "%PDF-test".getBytes(StandardCharsets.US_ASCII);
        String hash =
                HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
        storage.save("7/document", content, content.length, hash, "application/pdf");
        assertThat(storage.verify("7/document", content.length, hash)).isTrue();
        assertThat(storage.readablePath("7/document")).startsWith(root);
        assertThatThrownBy(
                        () ->
                                storage.save(
                                        "../escape",
                                        content,
                                        content.length,
                                        hash,
                                        "application/pdf"))
                .isInstanceOf(DomainException.class);
    }

    @Test
    void signatureBindsTheFileAndExpiry() {
        var storage = new LocalFileStorage(root.toString(), "test-key");
        long expiry = Instant.now().plusSeconds(60).getEpochSecond();
        String signature = storage.sign(1L, expiry);
        assertThat(storage.validSignature(1L, signature, Long.toString(expiry))).isTrue();
        assertThat(storage.validSignature(2L, signature, Long.toString(expiry))).isFalse();
        assertThat(storage.validSignature(1L, signature, Long.toString(expiry - 120))).isFalse();
    }
}
