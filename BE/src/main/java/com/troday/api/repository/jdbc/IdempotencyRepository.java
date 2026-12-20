package com.troday.api.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Map;

@Repository
public class IdempotencyRepository {
    private final JdbcTemplate jdbc;

    public IdempotencyRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void reserve(String scope, String payload) {
        jdbc.update(
                "INSERT INTO api_request_replays(scope_hash,payload_hash) VALUES (?,?)",
                scope,
                payload);
    }

    public Map<String, Object> find(String scope) {
        return jdbc.queryForMap("SELECT * FROM api_request_replays WHERE scope_hash=?", scope);
    }

    public void complete(String scope, int status, byte[] response) {
        jdbc.update(
                "UPDATE api_request_replays SET"
                    + " state='COMPLETED',response_status=?,response_body=?,completed_at=UTC_TIMESTAMP(6)"
                    + " WHERE scope_hash=?",
                status,
                response,
                scope);
    }
}
