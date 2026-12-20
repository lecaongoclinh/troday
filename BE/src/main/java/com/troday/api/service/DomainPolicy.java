package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.AuditTarget;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.FileAsset;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.realtime.RealtimePublisher;
import com.troday.api.repository.FileAssetRepository;
import com.troday.api.repository.jdbc.WorkflowRepository;

import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Map;
import java.util.Objects;

/** Shared domain policies. Persistence and delivery are delegated to their respective ports. */
@Service
public class DomainPolicy {
    private final WorkflowRepository workflows;
    private final FileAssetRepository files;
    private final AuditService audit;
    private final RealtimePublisher realtime;

    public DomainPolicy(
            WorkflowRepository workflows,
            FileAssetRepository files,
            AuditService audit,
            RealtimePublisher realtime) {
        this.workflows = workflows;
        this.files = files;
        this.audit = audit;
        this.realtime = realtime;
    }

    public boolean publicPost(Long id) {
        return workflows.publicPost(id);
    }

    public boolean contractReader(Long contractId, Long userId) {
        return workflows.contractReader(contractId, userId);
    }

    public boolean representative(Long contractId, Long userId) {
        return workflows.representative(contractId, userId);
    }

    public void roomReader(Long roomId, Long userId) {
        if (!workflows.canReadRoom(roomId, userId))
            throw new DomainException(Failure.NOT_FOUND, "Không tìm thấy phòng được phép xem");
    }

    public void activeFile(Long id, Long owner, String... purposes) {
        FileAsset file = files.findById(id).orElse(null);
        if (file == null
                || !Objects.equals(file.getOwnerUserId(), owner)
                || !"ACTIVE".equals(file.getStatus())
                || !Arrays.asList(purposes).contains(file.getPurpose()))
            throw new DomainException(
                    Failure.INVALID_INPUT, "Tệp chưa hoàn tất hoặc không đúng chủ sở hữu/mục đích");
    }

    public void audit(
            Long actor,
            AuditTarget targetType,
            Long target,
            String action,
            String reason,
            Object before,
            Object after) {
        audit.record(actor, targetType, target, action, reason, before, after);
    }

    public void notifyUser(
            Long user,
            String type,
            String resource,
            Long resourceId,
            String title,
            String content,
            String key) {
        workflows.insertNotification(user, type, resource, resourceId, title, content, key);
        realtime.publish(
                user,
                "notification",
                key,
                Map.of("type", type, "resourceType", resource, "resourceId", resourceId));
    }

    public void expectedVersion(OperationContext context, JsonNode body, String key, Long actual) {
        String value = context.expectedVersion();
        if (value == null && body != null && body.hasNonNull(key)) value = body.get(key).asText();
        if (value == null)
            throw new DomainException(Failure.VERSION_REQUIRED, "Cần phiên bản hiện tại");
        try {
            if (!Objects.equals(Long.valueOf(value.replace("\"", "")), actual))
                throw new DomainException(Failure.CONFLICT, "Phiên bản đã thay đổi");
        } catch (NumberFormatException exception) {
            throw new DomainException(Failure.INVALID_INPUT, "Phiên bản không hợp lệ");
        }
    }

    public void lockContract(Long id) {
        workflows.lockContract(id);
    }

    public <T> T current(Class<T> type, Long id) {
        return workflows.current(type, id);
    }
}
