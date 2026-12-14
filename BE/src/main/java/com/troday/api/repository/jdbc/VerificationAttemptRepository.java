package com.troday.api.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.*;

@Repository
public class VerificationAttemptRepository {
    private final JdbcTemplate jdbc;

    public VerificationAttemptRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void failed(Long id) {
        jdbc.update(
                "UPDATE verification_tokens SET attempt_count=LEAST(max_attempts,attempt_count+1)"
                        + " WHERE id=?",
                id);
    }
}
