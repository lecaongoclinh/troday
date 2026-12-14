package com.troday.api.repository.jdbc;

import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RoomVectorsQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public RoomVectorsQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public int insertPostEmbeddingsForSave(
            String postEmbeddingsId,
            String argument2,
            int argument3,
            byte[] argument4,
            long argument5) {
        return jdbc.update(
                """
INSERT INTO post_embeddings (post_id,model_version,source_hash,dimension,embedding)
SELECT id,?,?,?,? FROM posts WHERE id=?
ON DUPLICATE KEY UPDATE source_hash=VALUES(source_hash),dimension=VALUES(dimension),
    embedding=VALUES(embedding),updated_at=UTC_TIMESTAMP(6)
""",
                postEmbeddingsId,
                argument2,
                argument3,
                argument4,
                argument5);
    }
}
