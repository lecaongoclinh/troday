CREATE TABLE IF NOT EXISTS api_chat_groups (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 source_conversation_id BIGINT NOT NULL,
 creator_id BIGINT NOT NULL,
 title VARCHAR(150) NOT NULL,
 client_key VARCHAR(36) NOT NULL,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 UNIQUE KEY uq_group_command (creator_id,client_key),
 FOREIGN KEY (source_conversation_id) REFERENCES conversations(id),
 FOREIGN KEY (creator_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS api_chat_group_members (
 group_id BIGINT NOT NULL,
 user_id BIGINT NOT NULL,
 status VARCHAR(16) NOT NULL,
 last_read_message_id BIGINT NOT NULL DEFAULT 0,
 PRIMARY KEY (group_id,user_id),
 FOREIGN KEY (group_id) REFERENCES api_chat_groups(id),
 FOREIGN KEY (user_id) REFERENCES users(id),
 CHECK (status IN ('PENDING','ACTIVE','REJECTED','LEFT'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS api_chat_group_messages (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 group_id BIGINT NOT NULL,
 sender_id BIGINT NOT NULL,
 client_key VARCHAR(36) NOT NULL,
 content VARCHAR(2000) NOT NULL,
 sent_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 UNIQUE KEY uq_group_message_command (sender_id,client_key),
 KEY ix_group_messages (group_id,id),
 FOREIGN KEY (group_id,sender_id) REFERENCES api_chat_group_members(group_id,user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
