package com.troday.api.repository.jdbc;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.PageResult;
import com.troday.api.dto.ai.ModelVersions;
import com.troday.api.dto.post.RoomSearchCriteria;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.*;

@Repository
public class PostQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public PostQueries(JdbcTemplate jdbc, WorkflowRepository support, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.support = support;
        this.mapper = mapper;
    }

    private final ObjectMapper mapper;
    private static final String AVAILABLE_ROOMS =
            """
FROM posts p JOIN rooms r ON r.id=p.room_id JOIN rental_houses h ON h.id=r.house_id
WHERE p.status='APPROVED' AND p.availability_status='OPEN'
AND (p.availability_expires_at IS NULL OR p.availability_expires_at>UTC_TIMESTAMP(6))
AND r.status='AVAILABLE' AND EXISTS(SELECT id FROM v_effective_house_verifications v WHERE v.house_id=h.id)
""";
    private static final String NEWEST = "COALESCE(p.published_at,p.created_at) DESC,p.id DESC";
    private static final String KEYWORDS =
            "CONCAT_WS(' ',p.title,p.content,h.address,r.room_number)";

    public List<Map<String, Object>> lockPostsForUpdate(Long postsId) {
        return jdbc.queryForList("SELECT id FROM posts WHERE id=? FOR UPDATE", postsId);
    }

    public List<Map<String, Object>> lockPostsForUpdate2(Long postsId) {
        return jdbc.queryForList("SELECT id FROM posts WHERE id=? FOR UPDATE", postsId);
    }

    public int updatePostsForUpdate(Long postsId) {
        return jdbc.update(
                "UPDATE posts SET reviewed_by_id=NULL,reviewed_at=NULL,rejection_reason=NULL WHERE"
                        + " id=?",
                postsId);
    }

    public PageResult<Long> findPostsPageForAdminList(List<Object> argument1, OperationContext r) {
        return support.page(
                r,
                "FROM posts p JOIN rooms r ON r.id=p.room_id WHERE 1=1",
                "p.id",
                "CONCAT_WS(' ',p.title,p.content,r.room_number)",
                "p.id DESC",
                argument1,
                Map.of("status", "p.status", "roomId", "p.room_id", "houseId", "p.house_id"));
    }

    public List<Map<String, Object>> lockPostsForDecision(Long postsId) {
        return jdbc.queryForList("SELECT id FROM posts WHERE id=? FOR UPDATE", postsId);
    }

    public int updatePostsForDecision(Long reviewedById, Object rejectionReason, Long postsId) {
        return jdbc.update(
                "UPDATE posts SET"
                    + " reviewed_by_id=?,reviewed_at=UTC_TIMESTAMP(6),rejection_reason=?,published_at=CASE"
                    + " WHEN status='APPROVED' THEN COALESCE(published_at,UTC_TIMESTAMP(6)) ELSE"
                    + " published_at END WHERE id=?",
                reviewedById,
                rejectionReason,
                postsId);
    }

    public int updatePostsForHide(Long hiddenById, String hiddenReason, Long postsId) {
        return jdbc.update(
                "UPDATE posts SET hidden_by_id=?,hidden_at=UTC_TIMESTAMP(6),hidden_reason=? WHERE"
                        + " id=?",
                hiddenById,
                hiddenReason,
                postsId);
    }

    public java.util.List<com.troday.api.dto.file.FileLocation> findPostImagesForPost(Long postId) {
        return jdbc.query(
                "SELECT pi.file_id,pi.external_url FROM post_images pi LEFT JOIN files f ON"
                        + " f.id=pi.file_id WHERE pi.post_id=? AND (pi.external_url IS NOT NULL OR"
                        + " f.status='ACTIVE') ORDER BY pi.position",
                (row, index) ->
                        new com.troday.api.dto.file.FileLocation(
                                row.getObject("file_id", Long.class),
                                row.getString("external_url")),
                postId);
    }

    public List<Long> findPostImagesForPost2(Long postId) {
        return jdbc.queryForList(
                "SELECT file_id FROM post_images WHERE post_id=? AND file_id IS NOT NULL ORDER BY"
                        + " position",
                Long.class,
                postId);
    }

    public boolean existsVEffectiveHouseVerificationsForEffectiveRight(Long houseId) {
        return support.exists(
                "SELECT id FROM v_effective_house_verifications WHERE house_id=?", houseId);
    }

    public int deletePostImagesForReplaceImages(Long postId) {
        return jdbc.update("DELETE FROM post_images WHERE post_id=?", postId);
    }

    public int insertPostImagesForReplaceImages(Long postId, Long fileId, int position) {
        return jdbc.update(
                "INSERT INTO post_images(post_id,file_id,position) VALUES (?,?,?)",
                postId,
                fileId,
                position);
    }

    public PageResult<Long> findLandlordPostIds(
            OperationContext context, Long owner, LocalDateTime from, LocalDateTime until) {
        StringBuilder sql =
                new StringBuilder(
                        "FROM posts p JOIN rooms r ON r.id=p.room_id WHERE p.landlord_id=?");
        List<Object> args = new ArrayList<>();
        args.add(owner);
        if (from != null) {
            sql.append(" AND p.created_at>=?");
            args.add(from);
        }
        if (until != null) {
            sql.append(" AND p.created_at<?");
            args.add(until);
        }
        return support.page(
                context,
                sql.toString(),
                "p.id",
                "CONCAT_WS(' ',p.title,p.content,r.room_number)",
                "p.id DESC",
                args,
                Map.of("status", "p.status", "roomId", "p.room_id", "houseId", "p.house_id"));
    }

    private record SearchSql(String from, List<Object> args) {}

    private SearchSql searchSql(RoomSearchCriteria criteria) {
        StringBuilder sql = new StringBuilder(AVAILABLE_ROOMS);
        List<Object> args = new ArrayList<>();
        if (criteria.minArea() != null) {
            sql.append(" AND r.area>=?");
            args.add(criteria.minArea());
        }
        if (criteria.maxArea() != null) {
            sql.append(" AND r.area<=?");
            args.add(criteria.maxArea());
        }
        if (criteria.minRent() != null) {
            sql.append(" AND r.rent_price>=?");
            args.add(criteria.minRent());
        }
        if (criteria.maxRent() != null) {
            sql.append(" AND r.rent_price<=?");
            args.add(criteria.maxRent());
        }
        for (String amenity : criteria.amenities()) {
            sql.append(
                    " AND EXISTS(SELECT id FROM post_amenities a WHERE a.post_id=p.id AND"
                            + " a.amenity=?)");
            args.add(amenity);
        }
        if (criteria.radiusKm() != null) {
            sql.append(" AND ").append(distanceExpression(criteria)).append("<=?");
            args.add(criteria.radiusKm());
        }
        String[] fields = {"h.province_code", "h.id", "r.id", "h.locality_code"};
        String[] values = {
            criteria.provinceCode(), criteria.houseId(), criteria.roomId(), criteria.localityCode()
        };
        for (int i = 0; i < fields.length; i++)
            if (values[i] != null && !values[i].isBlank()) {
                sql.append(" AND ").append(fields[i]).append("=?");
                args.add(values[i]);
            }
        if (criteria.minCapacity() != null) {
            sql.append(" AND r.max_occupants>=?");
            args.add(criteria.minCapacity());
        }
        return new SearchSql(sql.toString(), args);
    }

    private String distanceExpression(RoomSearchCriteria criteria) {
        double latitude = criteria.lat().doubleValue(), longitude = criteria.lng().doubleValue();
        return "(6371*2*ASIN(SQRT(LEAST(1,POWER(SIN(RADIANS(h.latitude-("
                + latitude
                + "))/2),2)+COS(RADIANS("
                + latitude
                + "))*COS(RADIANS(h.latitude))*POWER(SIN(RADIANS(h.longitude-("
                + longitude
                + "))/2),2)))))";
    }

    public PageResult<Long> findSearchPostIds(
            OperationContext context, RoomSearchCriteria criteria, String sort, boolean keywords) {
        SearchSql sql = searchSql(criteria);
        String order =
                switch (sort) {
                    case "rentAsc" -> "r.rent_price ASC,p.id DESC";
                    case "rentDesc" -> "r.rent_price DESC,p.id DESC";
                    case "areaAsc" -> "r.area ASC,p.id DESC";
                    case "areaDesc" -> "r.area DESC,p.id DESC";
                    case "distance" -> distanceExpression(criteria) + " ASC,p.id DESC";
                    default -> NEWEST;
                };
        return support.page(
                context, sql.from(), "p.id", keywords ? KEYWORDS : "", order, sql.args(), Map.of());
    }

    public long countSearch(RoomSearchCriteria criteria) {
        SearchSql sql = searchSql(criteria);
        return jdbc.queryForObject(
                "SELECT COUNT(*) " + sql.from(), Long.class, sql.args().toArray());
    }

    public List<RoomVectorRow> findVectorCandidates(RoomSearchCriteria criteria) {
        SearchSql sql = searchSql(criteria);
        return vectorRows(sql.from(), sql.args(), " ORDER BY " + NEWEST);
    }

    public List<RoomVectorRow> findVectorIndexBatch(long cursor, int size) {
        return vectorRows(
                AVAILABLE_ROOMS + " AND p.id>?", List.of(cursor), " ORDER BY p.id LIMIT " + size);
    }

    private List<RoomVectorRow> vectorRows(String from, List<Object> scope, String suffix) {
        List<Object> args = new ArrayList<>();
        args.add(ModelVersions.ROOM_EMBEDDING);
        args.addAll(scope);
        return jdbc.query(
                """
SELECT p.id,COALESCE(p.published_at,p.created_at) AS published,p.title,p.content,h.address,h.area_label,h.province_code,h.locality_code,r.area,r.rent_price,r.max_occupants,
  COALESCE((SELECT JSON_ARRAYAGG(a.amenity) FROM post_amenities a WHERE a.post_id=p.id),JSON_ARRAY()) AS amenities,e.source_hash,e.dimension,e.embedding
"""
                        + from.replace(
                                "WHERE p.status",
                                "LEFT JOIN post_embeddings e ON e.post_id=p.id AND"
                                        + " e.model_version=? WHERE p.status")
                        + suffix,
                (row, index) ->
                        new RoomVectorRow(
                                row.getLong("id"),
                                row.getObject("published", LocalDateTime.class),
                                row.getString("title"),
                                row.getString("content"),
                                row.getString("address"),
                                row.getString("area_label"),
                                row.getString("province_code"),
                                row.getString("locality_code"),
                                row.getString("area"),
                                row.getString("rent_price"),
                                row.getString("max_occupants"),
                                amenities(row.getString("amenities")),
                                row.getString("source_hash"),
                                row.getInt("dimension"),
                                row.getBytes("embedding")),
                args.toArray());
    }

    private List<String> amenities(String value) throws SQLException {
        try {
            List<String> items = new ArrayList<>();
            mapper.readTree(value).forEach(item -> items.add(item.asText()));
            return items;
        } catch (JsonProcessingException exception) {
            throw new SQLException("Invalid room amenities", exception);
        }
    }
}
