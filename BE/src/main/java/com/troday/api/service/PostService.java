package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.dto.AuditTarget;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.post.RoomSearchCriteria;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.integration.ai.InferenceClient;
import com.troday.api.recommendation.RoomVectors;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.PostQueries;
import com.troday.api.repository.projection.RoomVectorRow;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PostService {
    private final ResultPage pages;

    private final PostQueries queries;

    private final DomainPolicy domain;
    private final RoomVectors roomVectors;
    private final RoomSearchProfiles roomSearchProfiles;
    private long indexCursor;
    private final PostRepository posts;
    private final RoomRepository rooms;
    private final RentalHouseRepository houses;
    private final RentalHouseVerificationRepository verifications;
    private final FavoritePostRepository favorites;
    private final PostAmenityRepository postAmenities;

    public PostService(
            PostRepository posts,
            RoomRepository rooms,
            RentalHouseRepository houses,
            RentalHouseVerificationRepository verifications,
            FavoritePostRepository favorites,
            PostAmenityRepository postAmenities,
            PostQueries queries,
            DomainPolicy domain,
            RoomVectors roomVectors,
            RoomSearchProfiles roomSearchProfiles,
            ObjectMapper mapper,
            ResultPage pages) {
        this.posts = posts;
        this.rooms = rooms;
        this.houses = houses;
        this.verifications = verifications;
        this.favorites = favorites;
        this.postAmenities = postAmenities;

        this.queries = queries;
        this.domain = domain;
        this.roomVectors = roomVectors;
        this.roomSearchProfiles = roomSearchProfiles;
        this.mapper = mapper;
        this.pages = pages;
    }

    public Map<String, Object> landlordPosts(OperationContext context) {
        Long owner = context.actor().requireUserId();
        LocalDate from = filterDate(context, "createdFrom"), to = filterDate(context, "createdTo");
        if (from != null && to != null && from.isAfter(to))
            throw bad("Ngày tạo từ phải trước hoặc bằng ngày tạo đến");
        return pages.apply(
                queries.findLandlordPostIds(
                                context,
                                owner,
                                from == null ? null : vietnamDayStart(from),
                                to == null ? null : vietnamDayStart(to.plusDays(1)))
                        .map(id -> postData(posts.findById(id).orElseThrow()))
                        .asMap(),
                context);
    }

    private LocalDate filterDate(OperationContext request, String name) {
        String value = request.parameter(name);
        if (value == null || value.isBlank()) return null;
        try {
            LocalDate date = LocalDate.parse(value);
            if (date.getYear() >= 1000 && date.getYear() < 9999) return date;
        } catch (DateTimeParseException ignored) {
        }
        throw bad("Ngày tạo phải có định dạng YYYY-MM-DD và nằm trong khoảng năm 1000–9998");
    }

    private LocalDateTime vietnamDayStart(LocalDate date) {
        return date.atStartOfDay(ZoneId.of("Asia/Ho_Chi_Minh"))
                .withZoneSameInstant(ZoneOffset.UTC)
                .toLocalDateTime();
    }

    @Transactional
    public Map<String, ?> create(OperationContext r, JsonNode b) {
        Long owner = r.actor().requireUserId();
        requireBody(b);
        Room room = room(b);
        RentalHouse house = ownedHouse(owner, room.getHouseId());
        Post p = new Post();
        p.setLandlordId(owner);
        p.setHouseId(house.getId());
        p.setRoomId(room.getId());
        apply(p, b);
        p.setPendingReviewSlot(nextPendingSlot(room.getId(), null));
        p.setStatus("PENDING_REVIEW");
        p = posts.save(p);
        replaceAmenities(p, b);
        replaceImages(p, b);
        return postData(p);
    }

    @Transactional
    public Map<String, ?> update(OperationContext r, Long id, JsonNode b) {
        Long owner = r.actor().requireUserId();
        queries.lockPostsForUpdate(id);
        Post p = ownedPost(owner, id);
        requireBody(b);
        queries.lockPostsForUpdate2(id);
        domain.expectedVersion(r, b, "contentVersion", p.getContentVersion());
        if (b.hasNonNull("roomId") && !Objects.equals(InputNumbers.id(b.get("roomId"), "roomId"), p.getRoomId()))
            throw bad("Không được đổi phòng của tin đã tồn tại");
        apply(p, b);
        p.setPendingReviewSlot(nextPendingSlot(p.getRoomId(), p.getId()));
        p.setStatus("PENDING_REVIEW");
        p.setContentVersion(Optional.ofNullable(p.getContentVersion()).orElse(1L) + 1);
        p = posts.saveAndFlush(p);
        queries.updatePostsForUpdate(p.getId());
        replaceAmenities(p, b);
        replaceImages(p, b);
        return postData(p);
    }

    public Map<String, Object> adminList(OperationContext r) {
        r.actor().requireAdminId();
        return pages.apply(
                queries.findPostsPageForAdminList(List.of(), r)
                        .map(id -> postData(posts.findById(id).orElseThrow()))
                        .asMap(),
                r);
    }

    @Transactional
    public Map<String, ?> decision(OperationContext r, Long id, JsonNode b) {
        Long reviewer = r.actor().requireAdminId();
        queries.lockPostsForDecision(id);
        Post p = findPost(id);
        domain.expectedVersion(r, b, "contentVersion", p.getContentVersion());
        if (!"PENDING_REVIEW".equals(p.getStatus()))
            throw conflict("Tin không ở trạng thái chờ duyệt");
        String d = text(b, "decision");
        if (!Set.of("APPROVE", "REJECT").contains(d))
            throw bad("decision phải là APPROVE hoặc REJECT");
        if ("APPROVE".equals(d) && !effectiveRight(p.getHouseId()))
            throw conflict("Quyền cho thuê nhà chưa hiệu lực");
        if ("REJECT".equals(d) && text(b, "reason").isBlank()) throw bad("Cần lý do từ chối");
        p.setStatus("APPROVE".equals(d) ? "APPROVED" : "REJECTED");
        p.setPendingReviewSlot(null);
        posts.saveAndFlush(p);
        queries.updatePostsForDecision(
                reviewer, "REJECTED".equals(p.getStatus()) ? text(b, "reason") : null, id);
        domain.audit(
                reviewer,
                AuditTarget.POST,
                id,
                "POST_" + d,
                text(b, "reason"),
                Map.of("status", "PENDING_REVIEW", "contentVersion", p.getContentVersion()),
                Map.of("status", p.getStatus()));
        domain.notifyUser(
                p.getLandlordId(),
                "POST_MODERATION",
                "POST",
                id,
                "Tin đăng đã được xử lý",
                p.getStatus(),
                "post:" + id + ":" + p.getContentVersion() + ":" + d);
        return postData(p);
    }

    @Transactional
    public Map<String, ?> hide(OperationContext r, Long id, JsonNode b) {
        Long actor = r.actor().requireUserId();
        Post p = findPost(id);
        if (!p.getLandlordId().equals(actor) && !isAdmin(r))
            throw forbidden("Không có quyền ẩn tin");
        if (!"APPROVED".equals(p.getStatus())) throw conflict("Chỉ được ẩn tin đang công khai");
        if (text(b, "reason").isBlank()) throw bad("Cần lý do ẩn tin");
        p.setStatus("HIDDEN");
        posts.saveAndFlush(p);
        queries.updatePostsForHide(actor, text(b, "reason"), id);
        domain.audit(
                actor,
                AuditTarget.POST,
                id,
                "POST_HIDE",
                text(b, "reason"),
                Map.of("status", "APPROVED"),
                Map.of("status", "HIDDEN"));
        return postData(p);
    }

    @Transactional
    public Map<String, ?> restore(OperationContext r, Long id) {
        r.actor().requireAdminId();
        Post p = findPost(id);
        if (!"HIDDEN".equals(p.getStatus())) throw conflict("Tin không ở trạng thái đã ẩn");
        if (!effectiveRight(p.getHouseId())) throw conflict("Quyền cho thuê nhà chưa hiệu lực");
        p.setStatus("APPROVED");
        posts.saveAndFlush(p);
        domain.audit(
                r.actor().requireAdminId(),
                AuditTarget.POST,
                id,
                "POST_RESTORE",
                "Khôi phục tin",
                Map.of("status", "HIDDEN"),
                Map.of("status", "APPROVED"));
        return postData(p);
    }

    /** Public search for available rooms. */
    public Map<String, Object> explore(OperationContext context) {
        RoomSearchProfiles.Criteria criteria = roomSearchProfiles.forSearch(context);
        RoomSearchCriteria search =
                roomSearch(criteria == null ? context::parameter : criteria::filter);
        String sort = Optional.ofNullable(context.parameter("sort")).orElse("newest");
        if (!Set.of("newest", "rentAsc", "rentDesc", "areaAsc", "areaDesc", "distance")
                .contains(sort)) throw bad("sort không hợp lệ");
        if ("distance".equals(sort) && search.lat() == null)
            throw bad("Sắp xếp khoảng cách cần vị trí");
        return pages.apply(searchPage(context, search, sort, criteria, null), context);
    }

    private Map<String, Object> searchPage(
            OperationContext context,
            RoomSearchCriteria search,
            String sort,
            RoomSearchProfiles.Criteria criteria,
            Integer size) {
        OperationContext query =
                size == null ? context : context.withParameter("pageSize", size.toString());
        if (criteria instanceof RoomSearchProfiles.SavedSearch saved)
            query = query.withParameter("q", saved.q());
        return queries.findSearchPostIds(query, search, sort, keywordSearch(criteria))
                .map(id -> searchPost(posts.findById(id).orElseThrow(), search))
                .asMap();
    }

    private static boolean keywordSearch(RoomSearchProfiles.Criteria criteria) {
        return criteria == null
                || criteria instanceof RoomSearchProfiles.SavedSearch saved && !saved.q().isBlank();
    }

    private Map<String, Object> searchPost(Post p, RoomSearchCriteria search) {
        var dto = postData(p);
        if (search.lat() != null) {
            var h = houses.findById(p.getHouseId()).orElseThrow();
            dto.put(
                    "distanceKm",
                    h.getLatitude() == null || h.getLongitude() == null
                            ? null
                            : distanceKm(
                                    search.lat(), search.lng(), h.getLatitude(), h.getLongitude()));
        }
        return dto;
    }

    private RoomSearchCriteria roomSearch(Function<String, String> parameter) {
        BigDecimal minArea = decimalParam(parameter, "minArea"),
                maxArea = decimalParam(parameter, "maxArea"),
                minRent = decimalParam(parameter, "minRent"),
                maxRent = decimalParam(parameter, "maxRent"),
                lat = decimalParam(parameter, "lat"),
                lng = decimalParam(parameter, "lng"),
                radius = decimalParam(parameter, "radiusKm");
        for (BigDecimal value : Arrays.asList(minArea, maxArea, minRent, maxRent, radius))
            if (value != null && value.signum() < 0)
                throw bad("Giá, diện tích và bán kính không được âm");
        if ((lat == null) != (lng == null)
                || radius != null && (lat == null || radius.signum() <= 0)
                || lat != null
                        && (lat.abs().compareTo(BigDecimal.valueOf(90)) > 0
                                || lng.abs().compareTo(BigDecimal.valueOf(180)) > 0))
            throw bad("Tọa độ hoặc bán kính không hợp lệ");
        if (minArea != null && maxArea != null && minArea.compareTo(maxArea) > 0
                || minRent != null && maxRent != null && minRent.compareTo(maxRent) > 0)
            throw bad("Khoảng giá hoặc diện tích không hợp lệ");
        BigDecimal capacity = decimalParam(parameter, "minCapacity");
        if (capacity != null
                && (capacity.signum() <= 0 || capacity.stripTrailingZeros().scale() > 0))
            throw bad("Sức chứa tối thiểu phải là số nguyên dương");
        return new RoomSearchCriteria(
                minArea,
                maxArea,
                minRent,
                maxRent,
                lat,
                lng,
                radius,
                csv(parameter.apply("amenities")),
                parameter.apply("provinceCode"),
                parameter.apply("houseId"),
                parameter.apply("roomId"),
                parameter.apply("localityCode"),
                capacity);
    }

    public Map<String, Object> recommendations(OperationContext r) {
        RoomSearchProfiles.Criteria criteria = roomSearchProfiles.forSearch(r);
        Function<String, String> parameter = criteria == null ? r::parameter : criteria::filter;
        RoomSearchCriteria search = roomSearch(parameter);
        String query =
                criteria == null ? RoomVectors.clean(r.parameter("q")) : criteria.embeddingText();
        if (criteria == null && (query.isBlank() || query.length() > 1000))
            throw bad("Nhập nhu cầu tìm phòng từ 1 đến 1.000 ký tự");
        int page = r.positive("page", 1, Integer.MAX_VALUE);
        int size = r.positive("pageSize", 10, 10);
        List<RoomVectors.Candidate> candidates =
                roomVectors.enabled() ? vectorCandidates(search) : List.of();
        var ranking =
                candidates.isEmpty()
                        ? Optional.<List<RoomVectors.Ranked>>empty()
                        : roomVectors.rank(query, candidates);
        if (ranking.isEmpty()) {
            long total = queries.countSearch(search);
            var fallback =
                    total == 0
                            ? Map.<String, Object>of(
                                    "items",
                                    List.of(),
                                    "page",
                                    page,
                                    "pageSize",
                                    size,
                                    "totalItems",
                                    0,
                                    "totalPages",
                                    0,
                                    "hasNext",
                                    false)
                            : searchPage(r, search, "newest", criteria, size);
            Map<String, Object> result = new LinkedHashMap<>(fallback);
            result.put(
                    "method",
                    total > 0 && keywordSearch(criteria) ? "keyword-fallback" : "filters-only");
            result.put("modelVersion", null);
            return pages.apply(result, r);
        }
        Map<Long, String> live =
                vectorCandidates(search).stream()
                        .collect(
                                Collectors.toMap(
                                        RoomVectors.Candidate::id,
                                        RoomVectors.Candidate::sourceHash));
        var valid =
                ranking.get().stream()
                        .filter(
                                row ->
                                        Objects.equals(
                                                row.candidate().sourceHash(),
                                                live.get(row.candidate().id())))
                        .toList();
        var items =
                valid.stream()
                        .skip((long) (page - 1) * size)
                        .limit(size)
                        .flatMap(
                                row ->
                                        posts
                                                .findById(row.candidate().id())
                                                .filter(this::isPublic)
                                                .stream()
                                                .map(
                                                        post -> {
                                                            var dto = searchPost(post, search);
                                                            var reasons = new ArrayList<String>();
                                                            if (decimalParam(parameter, "maxRent")
                                                                            != null
                                                                    || decimalParam(
                                                                                    parameter,
                                                                                    "minRent")
                                                                            != null)
                                                                reasons.add(
                                                                        "Trong khoảng giá đã chọn");
                                                            if (!csv(parameter.apply("amenities"))
                                                                    .isEmpty())
                                                                reasons.add(
                                                                        "Có đủ tiện ích đã chọn");
                                                            if (decimalParam(parameter, "radiusKm")
                                                                    != null)
                                                                reasons.add(
                                                                        "Trong bán kính đã chọn");
                                                            dto.put(
                                                                    "recommendation",
                                                                    Map.of(
                                                                            "score",
                                                                            row.score(),
                                                                            "method",
                                                                            "embedding-cosine",
                                                                            "modelVersion",
                                                                            InferenceClient
                                                                                    .EMBEDDING_VERSION,
                                                                            "explanations",
                                                                            reasons));
                                                            return dto;
                                                        }))
                        .toList();
        return pages.apply(
                Map.of(
                        "items",
                        items,
                        "page",
                        page,
                        "pageSize",
                        size,
                        "totalItems",
                        valid.size(),
                        "totalPages",
                        (valid.size() + size - 1) / size,
                        "hasNext",
                        (long) page * size < valid.size(),
                        "method",
                        "embedding-cosine",
                        "modelVersion",
                        InferenceClient.EMBEDDING_VERSION),
                r);
    }

    private List<RoomVectors.Candidate> vectorCandidates(RoomSearchCriteria search) {
        return queries.findVectorCandidates(search).stream().map(this::vectorCandidate).toList();
    }

    private RoomVectors.Candidate vectorCandidate(RoomVectorRow row) {
        String passage =
                RoomVectors.passage(
                        row.title(),
                        row.address(),
                        row.areaLabel(),
                        row.provinceCode(),
                        row.localityCode(),
                        row.area(),
                        row.rentPrice(),
                        row.capacity(),
                        row.amenities(),
                        row.content());
        return RoomVectors.candidate(
                row.id(),
                row.published(),
                passage,
                row.sourceHash(),
                row.dimension(),
                row.embedding());
    }

    private final ObjectMapper mapper;

    public void indexRoomVectors() {
        if (!roomVectors.enabled()) return;
        var batch =
                queries.findVectorIndexBatch(indexCursor, RoomVectors.BATCH_SIZE).stream()
                        .map(this::vectorCandidate)
                        .toList();
        roomVectors.warm(batch);
        indexCursor = batch.size() < RoomVectors.BATCH_SIZE ? 0 : batch.get(batch.size() - 1).id();
    }

    public Map<String, ?> publicDetail(Long id) {
        Post p = findPost(id);
        if (!isPublic(p)) throw notFound("Không tìm thấy tin công khai");
        return postData(p);
    }

    public Map<String, Object> favoriteList(OperationContext r) {
        Long user = r.actor().requireUserId();
        List<Map<String, Object>> result =
                favorites.findByUserIdOrderByCreatedAtDesc(user).stream()
                        .map(
                                f -> {
                                    Map<String, Object> item = new LinkedHashMap<>();
                                    item.put("postId", f.getPostId());
                                    item.put("savedAt", Objects.toString(f.getCreatedAt(), ""));
                                    item.put(
                                            "post",
                                            posts.findById(f.getPostId())
                                                    .filter(this::isPublic)
                                                    .map(this::postData)
                                                    .orElse(null));
                                    return item;
                                })
                        .toList();
        return pages.apply(result, r);
    }

    @Transactional
    public Map<String, ?> favoriteAdd(OperationContext r, Long id) {
        Long user = r.actor().requireUserId();
        Post p = findPost(id);
        if (!isPublic(p) || !effectiveRight(p.getHouseId()))
            throw notFound("Tin không còn khả dụng");
        if (favorites.findByUserIdAndPostId(user, id).isEmpty()) {
            FavoritePost f = new FavoritePost();
            f.setUserId(user);
            f.setPostId(id);
            f.setCreatedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
            favorites.save(f);
        }
        return Map.of("postId", id, "saved", true);
    }

    @Transactional
    public Map<String, ?> favoriteRemove(OperationContext r, Long id) {
        Long user = r.actor().requireUserId();
        favorites.findByUserIdAndPostId(user, id).ifPresent(favorites::delete);
        return Map.of("postId", id, "saved", false);
    }

    private boolean matches(
            Post p,
            String q,
            String province,
            BigDecimal minArea,
            BigDecimal maxRent,
            BigDecimal lat,
            BigDecimal lng,
            BigDecimal radius,
            Set<String> amenities) {
        Room room = rooms.findById(p.getRoomId()).orElse(null);
        RentalHouse house = houses.findById(p.getHouseId()).orElse(null);
        if (room == null || house == null) return false;
        String haystack =
                (Objects.toString(p.getTitle(), "") + " " + Objects.toString(p.getContent(), ""))
                        .toLowerCase();
        if (q != null && !haystack.contains(q.toLowerCase())) return false;
        if (province != null && !province.equals(house.getProvinceCode())) return false;
        if (minArea != null && (room.getArea() == null || room.getArea().compareTo(minArea) < 0))
            return false;
        if (maxRent != null
                && (room.getRentPrice() == null || room.getRentPrice().compareTo(maxRent) > 0))
            return false;
        if (!amenities.isEmpty()
                && !new HashSet<>(
                                postAmenities.findByPostId(p.getId()).stream()
                                        .map(PostAmenity::getAmenity)
                                        .toList())
                        .containsAll(amenities)) return false;
        if (lat != null
                && lng != null
                && radius != null
                && (house.getLatitude() == null
                        || house.getLongitude() == null
                        || distanceKm(lat, lng, house.getLatitude(), house.getLongitude())
                                > radius.doubleValue())) return false;
        return true;
    }

    private Comparator<Map<String, Object>> comparator(String sort) {
        Comparator<Map<String, Object>> newest =
                Comparator.comparing(
                        m -> ((Number) m.get("id")).longValue(), Comparator.reverseOrder());
        return switch (sort) {
            case "rentAsc" -> Comparator.comparing(m -> number(m.get("rentAmount")));
            case "rentDesc" ->
                    Comparator.comparing((Map<String, Object> m) -> number(m.get("rentAmount")))
                            .reversed();
            case "areaAsc" -> Comparator.comparing(m -> number(m.get("area")));
            case "areaDesc" ->
                    Comparator.comparing((Map<String, Object> m) -> number(m.get("area")))
                            .reversed();
            case "newest" -> newest;
            default -> throw bad("sort không hợp lệ");
        };
    }

    private Map<String, Object> postData(Post p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("landlordId", p.getLandlordId());
        m.put("houseId", p.getHouseId());
        m.put("roomId", p.getRoomId());
        m.put("title", Objects.toString(p.getTitle(), ""));
        m.put("content", Objects.toString(p.getContent(), ""));
        m.put("status", Objects.toString(p.getStatus(), ""));
        m.put("availabilityStatus", Objects.toString(p.getAvailabilityStatus(), "STALE"));
        m.put("contentVersion", Objects.toString(p.getContentVersion(), "1"));
        m.put(
                "createdAt",
                p.getCreatedAt() == null ? null : p.getCreatedAt().atOffset(ZoneOffset.UTC));
        Room room = rooms.findById(p.getRoomId()).orElse(null);
        m.put("area", room == null ? "" : Objects.toString(room.getArea(), ""));
        m.put("rentAmount", room == null ? "" : Objects.toString(room.getRentPrice(), ""));
        var house = houses.findPostHouse(p.getHouseId());
        m.put("room", roomData(room));
        m.put("house", house.map(row -> houseData(row.getHouse())).orElse(null));
        house.filter(row -> Objects.equals(row.getHouse().getLandlordId(), p.getLandlordId()))
                .map(RentalHouseRepository.PostHouse::getLandlordName)
                .map(String::strip)
                .filter(name -> !name.isEmpty())
                .ifPresent(name -> m.put("landlordSummary", Map.of("id", p.getLandlordId(), "fullName", name)));
        m.put(
                "amenities",
                postAmenities.findByPostId(p.getId()).stream()
                        .map(PostAmenity::getAmenity)
                        .toList());
        var photos = queries.findPostImagesForPost(p.getId());
        m.put("imageFileIds", queries.findPostImagesForPost2(p.getId()));
        m.put("images", photos);
        m.put("photoUrl", photos.isEmpty() ? "" : photos.get(0));
        return m;
    }

    private Map<String, Object> roomData(Room r) {
        if (r == null) return null;
        return Map.of(
                "id",
                r.getId(),
                "houseId",
                r.getHouseId(),
                "code",
                Objects.toString(r.getRoomNumber(), ""),
                "area",
                Objects.toString(r.getArea(), ""),
                "rentAmount",
                Objects.toString(r.getRentPrice(), ""),
                "depositAmount",
                Objects.toString(r.getDepositAmount(), ""),
                "capacity",
                Objects.toString(r.getMaxOccupants(), ""),
                "status",
                Objects.toString(r.getStatus(), ""));
    }

    private Map<String, Object> houseData(RentalHouse h) {
        if (h == null) return null;
        return Map.of(
                "id",
                h.getId(),
                "name",
                Objects.toString(h.getName(), ""),
                "address",
                Objects.toString(h.getAddress(), ""),
                "provinceCode",
                Objects.toString(h.getProvinceCode(), ""),
                "localityCode",
                Objects.toString(h.getLocalityCode(), ""));
    }

    private boolean isPublic(Post p) {
        return domain.publicPost(p.getId());
    }

    private int nextPendingSlot(Long roomId, Long excluded) {
        Set<Integer> used =
                posts.findByRoomIdAndStatus(roomId, "PENDING_REVIEW").stream()
                        .filter(p -> !Objects.equals(p.getId(), excluded))
                        .map(Post::getPendingReviewSlot)
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());
        return Arrays.stream(new int[] {1, 2, 3})
                .filter(i -> !used.contains(i))
                .findFirst()
                .orElseThrow(() -> conflict("Phòng đã đạt giới hạn 3 tin chờ duyệt"));
    }

    private Room room(JsonNode b) {
        if (!b.hasNonNull("roomId")) throw bad("roomId là bắt buộc");
        return rooms.findById(InputNumbers.id(b.get("roomId"), "roomId"))
                .orElseThrow(() -> notFound("Không tìm thấy phòng"));
    }

    private RentalHouse ownedHouse(Long owner, Long id) {
        RentalHouse h = houses.findById(id).orElseThrow(() -> notFound("Không tìm thấy nhà"));
        if (!h.getLandlordId().equals(owner)) throw forbidden("Bạn không sở hữu nhà này");
        return h;
    }

    private Post ownedPost(Long owner, Long id) {
        Post p = findPost(id);
        if (!p.getLandlordId().equals(owner)) throw forbidden("Bạn không sở hữu tin này");
        return p;
    }

    private Post findPost(Long id) {
        return posts.findById(id).orElseThrow(() -> notFound("Không tìm thấy tin đăng"));
    }

    private boolean effectiveRight(Long houseId) {
        return queries.existsVEffectiveHouseVerificationsForEffectiveRight(houseId);
    }

    private boolean isAdmin(OperationContext r) {
        try {
            r.actor().requireAdminId();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void apply(Post p, JsonNode b) {
        String title = text(b, "title"), content = text(b, "content");
        if (title.isBlank() || content.isBlank()) throw bad("title và content là bắt buộc");
        p.setTitle(title);
        p.setContent(content);
        p.setAvailabilityStatus("OPEN");
        p.setAvailabilityConfirmedAt(
                LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        p.setAvailabilityExpiresAt(
                LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS).plusDays(7));
    }

    private void replaceImages(Post p, JsonNode b) {
        if (!b.has("imageFileIds")) return;
        if (!b.get("imageFileIds").isArray() || b.get("imageFileIds").size() > 12)
            throw bad("Chỉ chọn tối đa 12 ảnh");
        Set<Long> seen = new HashSet<>();
        for (JsonNode id : b.get("imageFileIds")) {
            if (!seen.add(InputNumbers.id(id, "imageFileIds"))) throw bad("Ảnh bị trùng");
            domain.activeFile(InputNumbers.id(id, "imageFileIds"), p.getLandlordId(), "POST_IMAGE");
        }
        queries.deletePostImagesForReplaceImages(p.getId());
        int position = 0;
        for (Long id : seen) queries.insertPostImagesForReplaceImages(p.getId(), id, position++);
    }

    private void replaceAmenities(Post p, JsonNode b) {
        if (!b.has("amenities") || !b.get("amenities").isArray()) return;
        postAmenities.deleteByPostId(p.getId());
        postAmenities.flush();
        for (JsonNode value : b.get("amenities")) {
            String amenity = value.asText().trim();
            if (!amenity.isBlank()) {
                PostAmenity a = new PostAmenity();
                a.setPostId(p.getId());
                a.setAmenity(amenity);
                postAmenities.save(a);
            }
        }
    }

    private Set<String> csv(String value) {
        return value == null || value.isBlank()
                ? Set.of()
                : Arrays.stream(value.split(","))
                        .map(String::trim)
                        .filter(s -> !s.isBlank())
                        .collect(Collectors.toSet());
    }

    private BigDecimal decimalParam(Function<String, String> parameter, String key) {
        String v = parameter.apply(key);
        if (v == null || v.isBlank()) return null;
        if (!v.matches("-?[0-9]+([.][0-9]+)?")) throw bad(key + " không hợp lệ");
        try {
            return new BigDecimal(v);
        } catch (NumberFormatException e) {
            throw bad(key + " không hợp lệ");
        }
    }

    private double distanceKm(BigDecimal a, BigDecimal b, BigDecimal c, BigDecimal d) {
        double x = Math.toRadians(c.doubleValue() - a.doubleValue()),
                y = Math.toRadians(d.doubleValue() - b.doubleValue()),
                z =
                        Math.sin(x / 2) * Math.sin(x / 2)
                                + Math.cos(Math.toRadians(a.doubleValue()))
                                        * Math.cos(Math.toRadians(c.doubleValue()))
                                        * Math.sin(y / 2)
                                        * Math.sin(y / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(z), Math.sqrt(1 - z));
    }

    private double number(Object v) {
        try {
            return v == null || String.valueOf(v).isBlank()
                    ? Double.MAX_VALUE
                    : Double.parseDouble(String.valueOf(v));
        } catch (NumberFormatException e) {
            return Double.MAX_VALUE;
        }
    }

    private void requireBody(JsonNode b) {
        if (b == null || !b.isObject()) throw bad("JSON request là bắt buộc");
    }

    private String text(JsonNode b, String k) {
        return b != null && b.hasNonNull(k) ? b.get(k).asText() : "";
    }

    private DomainException bad(String m) {
        return new DomainException(Failure.INVALID_INPUT, m);
    }

    private DomainException conflict(String m) {
        return new DomainException(Failure.CONFLICT, m);
    }

    private DomainException forbidden(String m) {
        return new DomainException(Failure.FORBIDDEN, m);
    }

    private DomainException notFound(String m) {
        return new DomainException(Failure.NOT_FOUND, m);
    }
}
