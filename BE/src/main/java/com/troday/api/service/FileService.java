package com.troday.api.service;

import com.troday.api.dto.FileDownload;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.file.CreateUploadRequest;
import com.troday.api.dto.file.SignedDownload;
import com.troday.api.dto.file.UploadSession;
import com.troday.api.entity.FileAsset;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.FileAssetRepository;
import com.troday.api.repository.jdbc.FileQueries;
import com.troday.api.storage.FileStorage;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.io.*;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class FileService {
    private final ResultPage pages;

    private final FileQueries queries;

    private static final Set<String> PURPOSES =
            Set.of(
                    "AVATAR",
                    "POST_IMAGE",
                    "IDENTITY",
                    "LANDLORD_PROOF",
                    "CONTRACT",
                    "REPORT_EVIDENCE",
                    "CHAT_IMAGE");
    private static final Set<String> TYPES =
            Set.of("image/jpeg", "image/png", "image/webp", "application/pdf");
    private final FileAssetRepository files;
    private final DomainPolicy domain;
    private final FileStorage storage;

    public FileService(
            FileAssetRepository files,
            DomainPolicy domain,
            FileQueries queries,
            FileStorage storage,
            ResultPage pages) {
        this.files = files;
        this.domain = domain;
        this.queries = queries;
        this.storage = storage;
        this.pages = pages;
    }

    @Transactional
    public UploadSession createUploadSession(OperationContext r, CreateUploadRequest b) {
        Long owner = r.actor().requireUserId();
        if (b == null) throw bad("Cần thông tin tệp");
        String purpose = b.purpose(),
                name = b.originalName(),
                mime = b.mimeType(),
                sha = b.sha256() == null ? "" : b.sha256().toLowerCase(Locale.ROOT);
        long size = b.sizeBytes() == null ? -1 : b.sizeBytes();
        if (purpose == null
                || !PURPOSES.contains(purpose)
                || name == null
                || name.isBlank()
                || name.length() > 255
                || mime == null
                || !TYPES.contains(mime)
                || size < 1
                || size > 20_000_000
                || !sha.matches("[a-f0-9]{64}"))
            throw bad("Tên, loại, kích thước hoặc SHA-256 của tệp không hợp lệ");
        if (Set.of("AVATAR", "POST_IMAGE", "CHAT_IMAGE").contains(purpose)
                && !mime.startsWith("image/")) throw bad("Mục đích này yêu cầu ảnh");
        FileAsset x = new FileAsset();
        x.setOwnerUserId(owner);
        x.setStorageKey(owner + "/" + UUID.randomUUID());
        x.setOriginalName(name);
        x.setMimeType(mime);
        x.setSizeBytes(size);
        x.setSha256(sha);
        x.setPurpose(purpose);
        x.setVisibility(Set.of("AVATAR", "POST_IMAGE").contains(purpose) ? "PUBLIC" : "PRIVATE");
        x.setExpiresAt(
                LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS).plusMinutes(30));
        x = files.save(x);
        return new UploadSession(x.getId(), x.getStatus(), x.getExpiresAt(), mime, sha);
    }

    public void upload(OperationContext context, Long id, byte[] bytes) throws IOException {
        FileAsset file = owned(context, id);
        staged(file);
        storage.save(
                file.getStorageKey(),
                bytes,
                file.getSizeBytes(),
                file.getSha256(),
                file.getMimeType());
    }

    @Transactional
    public Map<String, ?> complete(OperationContext r, Long id) throws IOException {
        FileAsset x = owned(r, id);
        if ("ACTIVE".equals(x.getStatus())) return metadata(x);
        staged(x);
        if (!storage.verify(x.getStorageKey(), x.getSizeBytes(), x.getSha256()))
            throw conflict("Chưa nhận được nội dung tệp hợp lệ");
        x.setStatus("ACTIVE");
        x.setExpiresAt(null);
        return metadata(files.save(x));
    }

    public Map<String, Object> metadata(OperationContext r, Long id) {
        FileAsset x = find(id);
        reader(r, x);
        return pages.apply(metadata(x), r);
    }

    public SignedDownload downloadLink(OperationContext context, Long id) {
        FileAsset file = find(id);
        reader(context, file);
        active(file);
        Instant expires = Instant.now().plusSeconds(600);
        return new SignedDownload(id, storage.sign(id, expires.getEpochSecond()), expires);
    }

    public FileDownload content(OperationContext context, Long id) {
        FileAsset file = find(id);
        active(file);
        if (!storage.validSignature(id, context.parameter("token"), context.parameter("expires")))
            reader(context, file);
        return new FileDownload(
                storage.readablePath(file.getStorageKey()),
                file.getMimeType(),
                file.getOriginalName());
    }

    @Transactional
    public Map<String, ?> delete(OperationContext r, Long id) {
        FileAsset x = owned(r, id);
        if (referenced(id)
                || x.getReportId() != null
                || x.getChatMessageId() != null
                || x.getLandlordVerificationId() != null)
            throw conflict("Tệp còn được tham chiếu hoặc giữ làm minh chứng");
        x.setStatus("DELETED");
        x.setDeletedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        return metadata(files.save(x));
    }

    public boolean referenced(Long id) {
        return queries.isReferenced(id);
    }

    private void reader(OperationContext r, FileAsset x) {
        if ("ACTIVE".equals(x.getStatus())
                && "PUBLIC".equals(x.getVisibility())
                && (queries.existsPersonalProfilesForReader(x.getId())
                        || queries.existsPostImagesForReader(x.getId()))) return;
        Long uid = r.actor().requireUserId();
        if (uid.equals(x.getOwnerUserId())) return;
        if (queries.existsAdminsForReader(uid)
                && ("IDENTITY".equals(x.getPurpose()) && referenced(x.getId())
                        || "LANDLORD_PROOF".equals(x.getPurpose()) && referenced(x.getId())
                        || x.getReportId() != null)) return;
        if (x.getChatMessageId() != null
                && queries.existsChatMessagesForReader(x.getChatMessageId(), uid)) return;
        if (queries.existsContractsForReader(x.getId(), uid, uid)) return;
        throw new DomainException(Failure.FORBIDDEN, "Không có quyền đọc tệp");
    }

    private FileAsset owned(OperationContext r, Long id) {
        FileAsset x = find(id);
        if (!x.getOwnerUserId().equals(r.actor().requireUserId()))
            throw new DomainException(Failure.FORBIDDEN, "Không sở hữu tệp");
        return x;
    }

    private FileAsset find(Long id) {
        return files.findById(id).orElseThrow(this::missing);
    }

    private void staged(FileAsset x) {
        if (!"STAGED".equals(x.getStatus())
                || x.getExpiresAt() == null
                || x.getExpiresAt()
                        .isBefore(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS)))
            throw conflict("Phiên tải tệp đã hết hạn hoặc đã hoàn tất");
    }

    private void active(FileAsset x) {
        if (!"ACTIVE".equals(x.getStatus())) throw missing();
    }

    private Map<String, Object> metadata(FileAsset x) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", x.getId());
        m.put("originalName", x.getOriginalName());
        m.put("mimeType", x.getMimeType());
        m.put("sizeBytes", x.getSizeBytes());
        m.put("sha256", x.getSha256());
        m.put("purpose", x.getPurpose());
        m.put("visibility", x.getVisibility());
        m.put("status", x.getStatus());
        return m;
    }

    private DomainException bad(String m) {
        return new DomainException(Failure.INVALID_INPUT, m);
    }

    private DomainException conflict(String m) {
        return new DomainException(Failure.CONFLICT, m);
    }

    private DomainException missing() {
        return new DomainException(Failure.NOT_FOUND, "Không tìm thấy nội dung tệp");
    }
}
