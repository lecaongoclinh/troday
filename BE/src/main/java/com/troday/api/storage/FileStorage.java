package com.troday.api.storage;

import java.io.IOException;
import java.nio.file.Path;

public interface FileStorage {
    void save(String key, byte[] content, long expectedSize, String expectedHash, String mimeType)
            throws IOException;

    boolean verify(String key, long expectedSize, String expectedHash) throws IOException;

    Path readablePath(String key);

    String sign(Long fileId, long expiry);

    boolean validSignature(Long fileId, String token, String expiry);
}
