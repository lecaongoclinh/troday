package com.troday.api.repository.jdbc;

import com.troday.api.dto.post.SearchProfileKind;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RoomSearchProfilesQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public RoomSearchProfilesQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public int insertRoomSearchProfilesForPut(long details, String argument2, String argument3) {
        return jdbc.update(
                """
                INSERT INTO room_search_profiles (tenant_id, details) VALUES (?, ?)
                ON DUPLICATE KEY UPDATE details=?
                """,
                details,
                argument2,
                argument3);
    }

    public int insertRoomSavedSearchesForPutSavedSearch(
            long details, String argument2, String argument3) {
        return jdbc.update(
                """
                INSERT INTO room_saved_searches (tenant_id, details) VALUES (?, ?)
                ON DUPLICATE KEY UPDATE details=?
                """,
                details,
                argument2,
                argument3);
    }

    public boolean existsTenantsForTenant(long tenantsId) {
        return support.exists("SELECT id FROM tenants WHERE id=?", tenantsId);
    }

    public String findDetails(SearchProfileKind kind, long tenant) {
        String table =
                switch (kind) {
                    case PROFILE -> "room_search_profiles";
                    case SAVED_SEARCH -> "room_saved_searches";
                };
        return jdbc
                .queryForList(
                        "SELECT details FROM " + table + " WHERE tenant_id=?", String.class, tenant)
                .stream()
                .findFirst()
                .orElse(null);
    }
}
