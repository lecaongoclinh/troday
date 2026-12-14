package com.troday.api.service;

import com.troday.api.dto.AuditTarget;
import com.troday.api.repository.jdbc.WorkflowRepository;
import com.troday.api.support.JsonCodec;

import org.springframework.stereotype.Service;

@Service
public class AuditService {
    private final WorkflowRepository repository;
    private final JsonCodec json;

    public AuditService(WorkflowRepository repository, JsonCodec json) {
        this.repository = repository;
        this.json = json;
    }

    public void record(
            Long actor,
            AuditTarget targetType,
            Long target,
            String action,
            String reason,
            Object before,
            Object after) {
        repository.insertAudit(
                actor,
                targetType,
                target,
                action,
                reason == null || reason.isBlank() ? "Đã đối chiếu hồ sơ" : reason,
                json.write(before),
                json.write(after));
    }
}
