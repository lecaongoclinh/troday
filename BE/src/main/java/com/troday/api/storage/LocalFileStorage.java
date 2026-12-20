package com.troday.api.storage;

import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

@Component
public class LocalFileStorage implements FileStorage {
    private final Path root;
    private final byte[] signingKey;

    public LocalFileStorage(
            @Value("${troday.files.root:uploads}") String root,
            @Value("${troday.files.signing-secret:}") String secret) {
        this.root = Path.of(root).toAbsolutePath().normalize();
        signingKey =
                (secret.isBlank() ? UUID.randomUUID().toString() : secret)
                        .getBytes(StandardCharsets.UTF_8);
    }

    public void save(String key, byte[] bytes, long size, String hash, String mimeType)
            throws IOException {
        if (bytes.length > 20_000_000
                || bytes.length != size
                || !sha(bytes).equals(hash)
                || !matchesType(bytes, mimeType))
            throw new DomainException(
                    Failure.INVALID_INPUT,
                    "Nội dung, dung lượng hoặc SHA-256 không khớp tệp đã khai báo");
        Path target = path(key);
        Files.createDirectories(target.getParent());
        Path temporary = Files.createTempFile(target.getParent(), "upload-", ".tmp");
        try {
            Files.write(temporary, bytes);
            Files.move(
                    temporary,
                    target,
                    StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(temporary);
        }
    }

    public boolean verify(String key, long size, String hash) throws IOException {
        Path path = path(key);
        return Files.isRegularFile(path)
                && Files.size(path) == size
                && sha(Files.readAllBytes(path)).equals(hash);
    }

    public Path readablePath(String key) {
        Path path = path(key);
        if (!Files.isRegularFile(path))
            throw new DomainException(Failure.NOT_FOUND, "Không tìm thấy nội dung tệp");
        return path;
    }

    public String sign(Long id, long expiry) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            return HexFormat.of()
                    .formatHex(mac.doFinal((id + ":" + expiry).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(exception);
        }
    }

    public boolean validSignature(Long id, String token, String rawExpiry) {
        if (token == null || rawExpiry == null) return false;
        try {
            long expiry = Long.parseLong(rawExpiry);
            return expiry > Instant.now().getEpochSecond()
                    && MessageDigest.isEqual(
                            token.getBytes(StandardCharsets.UTF_8),
                            sign(id, expiry).getBytes(StandardCharsets.UTF_8));
        } catch (NumberFormatException exception) {
            return false;
        }
    }

    private Path path(String key) {
        Path path = root.resolve(key).normalize();
        if (!path.startsWith(root))
            throw new DomainException(Failure.INVALID_INPUT, "Đường dẫn tệp không hợp lệ");
        return path;
    }

    private String sha(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private boolean matchesType(byte[] bytes, String type) {
        return switch (type) {
            case "image/jpeg" ->
                    bytes.length > 3
                            && (bytes[0] & 255) == 255
                            && (bytes[1] & 255) == 216
                            && (bytes[2] & 255) == 255;
            case "image/png" ->
                    bytes.length > 8
                            && Arrays.equals(
                                    Arrays.copyOf(bytes, 8),
                                    new byte[] {(byte) 137, 80, 78, 71, 13, 10, 26, 10});
            case "image/webp" ->
                    bytes.length > 12
                            && new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("RIFF")
                            && new String(bytes, 8, 4, StandardCharsets.US_ASCII).equals("WEBP");
            case "application/pdf" ->
                    bytes.length > 5
                            && new String(bytes, 0, 5, StandardCharsets.US_ASCII).equals("%PDF-");
            default -> false;
        };
    }
}
