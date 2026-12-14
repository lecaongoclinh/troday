CREATE TABLE IF NOT EXISTS api_request_replays (
  scope_hash CHAR(64) NOT NULL PRIMARY KEY,
  payload_hash CHAR(64) NOT NULL,
  state VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  response_status INT,
  response_body MEDIUMBLOB,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  completed_at DATETIME(6),
  KEY ix_replay_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS api_room_inquiries (
  post_id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  landlord_id BIGINT NOT NULL,
  conversation_id BIGINT NOT NULL,
  PRIMARY KEY (post_id,tenant_id,landlord_id),
  UNIQUE KEY uq_inquiry_conversation (conversation_id),
  CONSTRAINT fk_api_inquiry_post FOREIGN KEY (post_id) REFERENCES posts(id),
  CONSTRAINT fk_api_inquiry_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS api_conversation_read_cursors (
  conversation_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  last_message_id BIGINT NOT NULL,
  PRIMARY KEY (conversation_id,user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS post_embeddings (
  post_id BIGINT NOT NULL,
  model_version VARCHAR(100) NOT NULL,
  source_hash CHAR(64) NOT NULL,
  dimension SMALLINT UNSIGNED NOT NULL,
  embedding BLOB NOT NULL,
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (post_id, model_version),
  CONSTRAINT fk_embedding_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS room_search_profiles (
  tenant_id BIGINT NOT NULL PRIMARY KEY,
  details JSON NOT NULL,
  CONSTRAINT fk_room_search_profile_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS room_saved_searches (
  tenant_id BIGINT NOT NULL PRIMARY KEY,
  details JSON NOT NULL,
  CONSTRAINT fk_room_saved_search_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS roommate_pair_feedback (
  low_profile_id BIGINT NOT NULL,
  high_profile_id BIGINT NOT NULL,
  low_profile_version BIGINT NOT NULL,
  high_profile_version BIGINT NOT NULL,
  feature_version VARCHAR(60) NOT NULL,
  feature_hash CHAR(64) NOT NULL,
  features JSON NOT NULL,
  preview_score SMALLINT UNSIGNED NOT NULL,
  low_suitable BOOLEAN,
  high_suitable BOOLEAN,
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (low_profile_id, high_profile_id, low_profile_version, high_profile_version, feature_version, feature_hash),
  KEY `ix_feedback_high_lookup` (`high_profile_id`),
  CONSTRAINT fk_feedback_low FOREIGN KEY (low_profile_id) REFERENCES roommate_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_feedback_high FOREIGN KEY (high_profile_id) REFERENCES roommate_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
