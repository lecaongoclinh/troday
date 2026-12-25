-- Apply once on the selected TroDay database after V012.
CREATE TABLE occupant_email_invitations (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  contract_id BIGINT NOT NULL,
  requested_by_id BIGINT NOT NULL,
  representative_room_tenant_id BIGINT NOT NULL,
  representative_consented_at DATETIME(6) NOT NULL,
  email VARCHAR(150) NOT NULL,
  planned_move_in_date DATE NOT NULL,
  message VARCHAR(2000),
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING_REGISTRATION',
  token_hash CHAR(64) UNIQUE,
  expires_at DATETIME(6) NOT NULL,
  claimed_at DATETIME(6),
  join_request_id BIGINT UNIQUE,
  delivery_status VARCHAR(16) NOT NULL DEFAULT 'QUEUED',
  queued_at DATETIME(6) NOT NULL,
  sending_at DATETIME(6),
  last_sent_at DATETIME(6),
  send_count INT NOT NULL DEFAULT 1,
  open_email VARCHAR(150) GENERATED ALWAYS AS
    (CASE WHEN status='PENDING_REGISTRATION' THEN email END) STORED,
  UNIQUE KEY uq_occupant_open_email (contract_id, open_email),
  KEY ix_occupant_delivery (status, delivery_status, queued_at),
  KEY ix_occupant_target (email, queued_at),
  KEY ix_occupant_sender (requested_by_id, queued_at),
  CONSTRAINT fk_invite_contract FOREIGN KEY (contract_id, representative_room_tenant_id)
    REFERENCES room_tenants(contract_id, id),
  CONSTRAINT fk_invite_sender FOREIGN KEY (representative_room_tenant_id, requested_by_id)
    REFERENCES room_tenants(id, tenant_id),
  CONSTRAINT fk_invite_join FOREIGN KEY (join_request_id) REFERENCES occupant_join_requests(id),
  CONSTRAINT ck_invite_status CHECK (status IN ('PENDING_REGISTRATION','CLAIMED','EXPIRED','CANCELLED')),
  CONSTRAINT ck_invite_delivery CHECK (delivery_status IN ('QUEUED','SENDING','SENT','FAILED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
