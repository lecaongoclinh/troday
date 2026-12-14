package com.troday.api.repository.jdbc;

import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.io.*;
import java.nio.file.*;
import java.time.*;
import java.util.*;

@Repository
public class FileQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public FileQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public boolean isReferenced(Long id) {
        for (String[] ref :
                new String[][] {
                    {"post_images", "file_id"},
                    {"personal_profiles", "avatar_file_id"},
                    {"tenant_identity_verifications", "identity_file_id"},
                    {"landlord_verifications", "identity_file_id"},
                    {"house_verification_documents", "file_id"},
                    {"contracts", "paper_document_file_id"},
                    {"contract_revisions", "document_file_id"},
                    {"contract_representative_history", "consent_file_id"}
                })
            if (support.exists("SELECT id FROM " + ref[0] + " WHERE " + ref[1] + "=?", id))
                return true;
        return false;
    }

    public boolean existsPersonalProfilesForReader(Long avatarFileId) {
        return support.exists(
                "SELECT id FROM personal_profiles WHERE avatar_file_id=?", avatarFileId);
    }

    public boolean existsPostImagesForReader(Long fileId) {
        return support.exists(
                "SELECT i.id FROM post_images i JOIN v_public_house_posts p ON p.id=i.post_id WHERE"
                    + " i.file_id=? AND p.availability_status='OPEN' AND (p.availability_expires_at"
                    + " IS NULL OR p.availability_expires_at>UTC_TIMESTAMP(6))",
                fileId);
    }

    public boolean existsAdminsForReader(Long adminsId) {
        return support.exists("SELECT id FROM admins WHERE id=?", adminsId);
    }

    public boolean existsChatMessagesForReader(Long chatMessagesId, Long userId) {
        return support.exists(
                "SELECT m.id FROM chat_messages m JOIN conversation_participants p ON"
                        + " p.conversation_id=m.conversation_id WHERE m.id=? AND p.user_id=? AND"
                        + " (SELECT COUNT(*) FROM conversation_participants p2 WHERE"
                        + " p2.conversation_id=m.conversation_id)=2",
                chatMessagesId,
                userId);
    }

    public boolean existsContractsForReader(
            Long paperDocumentFileId, Long landlordId, Long tenantId) {
        return support.exists(
                "SELECT c.id FROM contracts c WHERE c.paper_document_file_id=? AND (c.landlord_id=?"
                        + " OR EXISTS(SELECT 1 FROM room_tenants m WHERE m.contract_id=c.id AND"
                        + " m.tenant_id=?))",
                paperDocumentFileId,
                landlordId,
                tenantId);
    }
}
