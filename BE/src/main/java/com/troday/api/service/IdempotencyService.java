package com.troday.api.service;

import com.troday.api.dto.ReplayEntry;
import com.troday.api.repository.jdbc.IdempotencyRepository;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

@Service
public class IdempotencyService {
    private final IdempotencyRepository repository;

    public IdempotencyService(IdempotencyRepository repository) {
        this.repository = repository;
    }

    /** Null means this invocation owns the reservation; otherwise return its existing result. */
    public ReplayEntry reserve(String scope, String payload) {
        try {
            repository.reserve(scope, payload);
            return null;
        } catch (DuplicateKeyException conflict) {
            var row = repository.find(scope);
            Number status = (Number) row.get("response_status");
            return new ReplayEntry(
                    (String) row.get("payload_hash"),
                    "COMPLETED".equals(row.get("state")),
                    status == null ? 0 : status.intValue(),
                    (byte[]) row.get("response_body"));
        }
    }

    public void complete(String scope, int status, byte[] response) {
        repository.complete(scope, status, response);
    }
}
