package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal; import java.time.LocalDate; import java.time.LocalDateTime; import java.util.*;

@Service
public class RoommateService {
    private static final int RERANK_WINDOW = 100;
 @org.springframework.beans.factory.annotation.Autowired private DomainSupport domain;
    @org.springframework.beans.factory.annotation.Autowired private InferenceClient inference;
    @org.springframework.beans.factory.annotation.Autowired private RoommateVectors vectors;
    @org.springframework.beans.factory.annotation.Autowired private com.fasterxml.jackson.databind.ObjectMapper mapper;
    @org.springframework.beans.factory.annotation.Autowired private MessagingService messaging;
    private final AccountService accounts; private final RoommateProfileRepository profiles; private final LifestyleCriterionRepository criteria;
    private final ProfileLifestyleRepository lifestyles; private final RoommateRequestRepository requests;
    private final UserRepository users;
    public RoommateService(AccountService a, RoommateProfileRepository p, LifestyleCriterionRepository c, ProfileLifestyleRepository l, RoommateRequestRepository q, UserRepository users){accounts=a;profiles=p;criteria=c;lifestyles=l;requests=q;this.users=users;}
    public ApiResponseDto<?> myProfile(HttpServletRequest r){return ok("GET",profileData(my(r)));}
    public ApiResponseDto<?> areas(HttpServletRequest r) {
        accounts.authenticatedUserId(r);
        return ok("GET", RoommateAreas.BY_CODE.values());
    }
    @Transactional
    public ApiResponseDto<?> saveProfile(HttpServletRequest r, JsonNode body) {
        Long tenant = accounts.authenticatedUserId(r);
        if (body == null || !body.isObject()) throw bad("JSON request là bắt buộc");
        lockProfileOwners(tenant, tenant);
        RoommateProfile profile = profiles.findByTenantId(tenant).orElseGet(RoommateProfile::new);
        boolean existing = profile.getId() != null;
        if (existing) domain.expectedVersion(r, body, "profileVersion", profile.getProfileVersion());
        if (body.hasNonNull("profileVersion") && !Objects.equals(profile.getProfileVersion(), body.get("profileVersion").asLong()))
            throw conflict("Phiên bản hồ sơ đã thay đổi");
        var code = body.path("preferredAreaCode");
        var area = code.isTextual() ? RoommateAreas.BY_CODE.get(code.textValue()) : null;
        if (area == null) throw bad("Vui lòng chọn khu vực từ danh sách.");
        List<ProfileLifestyle> changes = body.has("criteria") ? parseLifestyles(body.get("criteria")) : null;
        applyProfile(profile, body, tenant);
        profile.setPreferredAreaCode(area.code());
        profile.setPreferredLocation(area.label());
        if (existing) profile.setProfileVersion(profile.getProfileVersion() + 1);
        profile = profiles.saveAndFlush(profile);
        if (changes != null) replaceLifestyles(profile.getId(), changes);
        return ok("PUT", profileData(profile));
    }
    public ApiResponseDto<?> publicProfile(HttpServletRequest r,Long id){accounts.authenticatedUserId(r);return ok("GET",publicProfileData(profiles.findById(id).filter(p->p.isActive()||p.getTenantId().equals(accounts.authenticatedUserId(r))||domain.exists("SELECT id FROM roommate_requests WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)",p.getTenantId(),accounts.authenticatedUserId(r),accounts.authenticatedUserId(r),p.getTenantId())).orElseThrow(()->notFound("Không tìm thấy hồ sơ"))));}
    public ApiResponseDto<?> criterionList(HttpServletRequest r){accounts.authenticatedUserId(r);return ok("GET",criteria.findByActiveTrue().stream().map(this::criterionData).toList());}
    public ApiResponseDto<?> myLifestyles(HttpServletRequest r){return ok("GET",lifestyles.findByProfileId(my(r).getId()).stream().map(this::lifestyleData).toList());}
    @Transactional
    public ApiResponseDto<?> saveLifestyles(HttpServletRequest r, JsonNode body) {
        Long tenant = accounts.authenticatedUserId(r);
        lockProfileOwners(tenant, tenant);
        RoommateProfile profile = my(r);
        if (body != null && body.hasNonNull("profileVersion"))
            domain.expectedVersion(r, body, "profileVersion", profile.getProfileVersion());
        List<ProfileLifestyle> changes = parseLifestyles(body == null ? null : body.get("criteria"));
        List<ProfileLifestyle> saved = replaceLifestyles(profile.getId(), changes);
        profile.setProfileVersion(profile.getProfileVersion() + 1);
        profiles.save(profile);
        return ok("PUT", Map.of("profileVersion", profile.getProfileVersion(), "items", saved.stream().map(this::lifestyleData).toList()));
    }

    private List<ProfileLifestyle> parseLifestyles(JsonNode rows) {
        if (rows == null || !rows.isArray()) throw bad("criteria là bắt buộc");
        Set<Long> seen = new HashSet<>();
        List<ProfileLifestyle> values = new ArrayList<>();
        for (JsonNode row : rows) {
            Long id = longValue(row, "criterionId");
            LifestyleCriterion criterion = criteria.findById(id).filter(LifestyleCriterion::isActive)
                .orElseThrow(() -> bad("criterionId không hợp lệ"));
            if (!seen.add(id)) throw bad("Tiêu chí bị trùng");
            JsonNode self = row.hasNonNull("selfValue") ? row.get("selfValue") : null;
            JsonNode preferred = row.hasNonNull("preferredValue") ? row.get("preferredValue") : null;
            if (self == null && preferred == null) throw bad("Mỗi tiêu chí cần giá trị bản thân hoặc mong muốn");
            validateValue(criterion, self, true);
            validateValue(criterion, preferred, false);
            int importance = row.path("importance").asInt(1);
            if (importance < 0 || importance > 5) throw bad("Mức độ quan trọng phải từ 0 đến 5");
            boolean mandatory = row.path("isMandatory").asBoolean(false);
            if (mandatory && preferred == null) throw bad("Tiêu chí bắt buộc cần có giá trị mong muốn");
            ProfileLifestyle value = new ProfileLifestyle();
            value.setCriterionId(id);
            value.setSelfValue(self == null ? null : self.toString());
            value.setPreferredValue(preferred == null ? null : preferred.toString());
            value.setMandatory(mandatory);
            value.setImportance(importance);
            values.add(value);
        }
        return values;
    }

    private List<ProfileLifestyle> replaceLifestyles(Long profileId, List<ProfileLifestyle> values) {
        lifestyles.deleteByProfileId(profileId);
        lifestyles.flush();
        values.forEach(value -> value.setProfileId(profileId));
        return lifestyles.saveAll(values);
    }

    private void lockProfileOwners(Long first, Long second) {
        domain.jdbc.queryForList("SELECT id FROM users WHERE id IN (?,?) ORDER BY id FOR UPDATE", first, second);
    }

    private record ActiveProfile(long version, String displayName, String gender) {}
    private record Match(RoommateProfile profile, RoommateFeatures.Pair pair, String revision,
                         Map<Long, RoommateFeatures.Preference> preferences, RoommateVectors.ProfileVectors vectors) {}

    public ApiResponseDto<?> matches(HttpServletRequest r) {
        RoommateProfile mine = my(r);
        if (!mine.isActive()) return ok("GET", List.of());
        var candidates = profiles.findByActiveTrue().stream().filter(p -> !p.getId().equals(mine.getId())).toList();
        var inputs = preferences();
        var active = activeProfiles();
        if (!current(active, mine)) return ok("GET", List.of());
        var first = inputs.getOrDefault(mine.getId(), Map.of());
        var viewer = RoommateVectors.profile(mine, first, active.get(mine.getId()).gender());
        var reviewed = reviewsBy(mine);
        boolean onlyLiked = "liked".equals(r.getParameter("reviewed"));
        List<Match> matches = new ArrayList<>();
        for (var candidate : candidates) {
            if (!current(active, candidate)) continue;
            var second = inputs.getOrDefault(candidate.getId(), Map.of());
            if (RoommateFeatures.compatible(first, second) && RoommateFeatures.compatible(second, first)) {
                var pair = RoommateFeatures.build(mine, candidate, first, second);
                String revision = feedbackRevision(mine, candidate, pair);
                Boolean vote = reviewed.get(revision);
                if (onlyLiked ? Boolean.TRUE.equals(vote) : vote == null) {
                    matches.add(new Match(candidate, pair, revision, second,
                        RoommateVectors.profile(candidate, second, active.get(candidate.getId()).gender())));
                }
            }
        }
        var similarity = vectors.compare(viewer, matches.stream().map(Match::vectors).toList());
        var shortlisted = java.util.stream.IntStream.range(0, matches.size()).boxed()
            .sorted(Comparator.<Integer>comparingDouble(index -> similarity.scores().get(index)).reversed()
                .thenComparingLong(index -> matches.get(index).profile().getId()))
            .limit(onlyLiked ? matches.size() : RERANK_WINDOW).toList();
        var prediction = onlyLiked ? Optional.<InferenceClient.Scores>empty()
            : inference.scoreRoommates(shortlisted.stream().map(index -> matches.get(index).pair().values()).toList());
        var latest = activeProfiles();
        if (!current(latest, mine)) return ok("GET", List.of());
        var responses = new ArrayList<Map<String,Object>>();
        for (int i = 0; i < shortlisted.size(); i++) {
            int index = shortlisted.get(i);
            Match match = matches.get(index);
            RoommateProfile candidate = match.profile();
            if (!current(latest, candidate)) continue;
            Map<String,Object> item = new LinkedHashMap<>();
            Map<String,Object> summary = publicProfileData(candidate);
            summary.put("displayName", latest.get(candidate.getId()).displayName());
            summary.put("lifestyles", match.preferences().values().stream().filter(p -> p.self() != null && !p.self().isNull())
                .map(p -> Map.of("code", p.code(), "label", p.name(), "value", p.self())).toList());
            item.put("profile", summary);
            item.put("score", prediction.isPresent() ? prediction.get().values().get(i) : similarity.scores().get(index));
            item.put("similarity", similarity.scores().get(index));
            item.put("embeddingVersion", similarity.version());
            item.put("algorithmVersion", prediction.map(InferenceClient.Scores::version).orElse(similarity.version()));
            item.put("method", prediction.isPresent() ? "logistic-regression" : "embedding-cosine");
            item.put("explanations", match.pair().explanations());
            item.put("feedbackRevision", match.revision());
            responses.add(item);
        }
        responses.sort(Comparator.<Map<String,Object>>comparingDouble(item -> ((Number)item.get("score")).doubleValue())
            .reversed().thenComparing(Comparator.comparingDouble((Map<String,Object> item) -> ((Number)item.get("similarity")).doubleValue()).reversed())
            .thenComparingLong(item -> ((Number)((Map<?,?>)item.get("profile")).get("id")).longValue()));
        return ok("GET", responses);
    }

    @Transactional
    public ApiResponseDto<?> feedback(HttpServletRequest r, Long profileId, JsonNode body) {
        if (body == null || !body.path("suitable").isBoolean()) throw bad("Chọn phù hợp hoặc không phù hợp");
        boolean suitable = body.path("suitable").asBoolean();
        if (body.has("sendInvitation") && !body.path("sendInvitation").isBoolean())
            throw bad("sendInvitation phải là true hoặc false");
        boolean sendInvitation = body.path("sendInvitation").asBoolean(false);
        if (sendInvitation && !suitable) throw bad("Chỉ hồ sơ được chọn phù hợp mới gửi lời mời");
        Long actor = accounts.authenticatedUserId(r);
        Long peerOwner = domain.jdbc.queryForList("SELECT tenant_id FROM roommate_profiles WHERE id=?", Long.class, profileId)
            .stream().findFirst().orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        if (actor.equals(peerOwner)) throw bad("Chọn hồ sơ của người khác");
        lockProfileOwners(actor, peerOwner);
        RoommateProfile mine = my(r);
        RoommateProfile peer = profiles.findById(profileId).orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        var active = activeProfiles();
        if (!current(active, mine) || !current(active, peer)) throw conflict("Hồ sơ không còn khả dụng");
        var inputs = preferences();
        var first = inputs.getOrDefault(mine.getId(), Map.of());
        var second = inputs.getOrDefault(peer.getId(), Map.of());
        if (!RoommateFeatures.compatible(first, second) || !RoommateFeatures.compatible(second, first))
            throw conflict("Tiêu chí bắt buộc đã thay đổi");
        var pair = RoommateFeatures.build(mine, peer, first, second);
        String revision = feedbackRevision(mine, peer, pair);
        if (!revision.equals(body.path("feedbackRevision").asText())) throw conflict("Hồ sơ đã thay đổi. Hãy tải lại gợi ý.");
        boolean isLow = mine.getId() < peer.getId();
        RoommateProfile low = isLow ? mine : peer, high = isLow ? peer : mine;
        boolean alreadyLiked = sendInvitation && Boolean.TRUE.equals(reviewsBy(mine).get(revision));
        int baseline = (int) Math.round(100 * RoommateVectors.structured(
            RoommateVectors.profile(mine, first, active.get(mine.getId()).gender()),
            RoommateVectors.profile(peer, second, active.get(peer.getId()).gender())));
        domain.jdbc.update("""
            INSERT INTO roommate_pair_feedback (low_profile_id,high_profile_id,low_profile_version,high_profile_version,
                feature_version,feature_hash,features,preview_score,low_suitable,high_suitable)
            VALUES (?,?,?,?,?,?,?,?,?,?)
            ON DUPLICATE KEY UPDATE low_suitable=COALESCE(VALUES(low_suitable),low_suitable),
                high_suitable=COALESCE(VALUES(high_suitable),high_suitable),updated_at=UTC_TIMESTAMP(6)
            """, low.getId(), high.getId(), low.getProfileVersion(), high.getProfileVersion(), InferenceClient.FEATURE_VERSION,
            revision, domain.json(pair.values()), baseline, isLow ? suitable : null, isLow ? null : suitable);
        if (!sendInvitation) return ok("PUT", Map.of("recorded", true));
        Optional<RoommateRequest> existing = openRequest(actor, peerOwner);
        if (existing.isPresent())
            return ok("PUT", Map.of("recorded", true, "invitationStatus", "ALREADY_OPEN", "invitationId", existing.get().getId()));
        if (alreadyLiked) return ok("PUT", Map.of("recorded", true));
        RoommateRequest invitation = inviteFromSwipe(mine, peer);
        return ok("PUT", Map.of("recorded", true, "invitationStatus", "SENT", "invitationId", invitation.getId()));
    }

    private RoommateRequest inviteFromSwipe(RoommateProfile mine, RoommateProfile peer) {
        Long contractId = representativeContract(peer).or(() -> representativeContract(mine)).orElse(null);
        boolean external = "EXTERNAL".equals(peer.getHousingStatus()) || "EXTERNAL".equals(mine.getHousingStatus());
        String scenario = contractId != null ? "JOIN_SYSTEM_ROOM" : external ? "JOIN_EXTERNAL_HOME" : "SEARCH_TOGETHER";
        return saveRequest(mine.getTenantId(), peer.getTenantId(), scenario, contractId,
            "Chào bạn, mình thấy hồ sơ của bạn phù hợp và muốn trao đổi thêm về việc ở ghép.");
    }

    private Optional<Long> representativeContract(RoommateProfile profile) {
        if (!"IN_SYSTEM".equals(profile.getHousingStatus()) || profile.getCurrentRoomTenantId() == null)
            return Optional.empty();
        return domain.jdbc.queryForList("""
            SELECT c.id FROM contracts c JOIN room_tenants rt
                ON c.representative_room_tenant_id=rt.id AND rt.contract_id=c.id
            WHERE rt.id=? AND rt.tenant_id=? AND rt.status='ACTIVE' AND c.status='ACTIVE'
            """, Long.class, profile.getCurrentRoomTenantId(), profile.getTenantId()).stream().findFirst();
    }

    private String feedbackRevision(RoommateProfile a, RoommateProfile b, RoommateFeatures.Pair pair) {
        RoommateProfile low = a.getId() < b.getId() ? a : b, high = low == a ? b : a;
        return RoomVectors.sha256(InferenceClient.FEATURE_VERSION + ":" + low.getId() + ":" + high.getId()
            + ":" + low.getProfileVersion() + ":" + high.getProfileVersion() + ":" + domain.json(pair.values()));
    }

    private Map<String, Boolean> reviewsBy(RoommateProfile viewer) {
        return domain.jdbc.query("""
            SELECT feature_hash, low_suitable AS suitable FROM roommate_pair_feedback
            WHERE low_profile_id=? AND low_profile_version=? AND low_suitable IS NOT NULL AND feature_version=?
            UNION ALL
            SELECT feature_hash, high_suitable AS suitable FROM roommate_pair_feedback
            WHERE high_profile_id=? AND high_profile_version=? AND high_suitable IS NOT NULL AND feature_version=?
            """, rs -> {
                Map<String, Boolean> reviews = new HashMap<>();
                while (rs.next()) reviews.put(rs.getString(1), rs.getBoolean(2));
                return reviews;
            }, viewer.getId(), viewer.getProfileVersion(), InferenceClient.FEATURE_VERSION,
               viewer.getId(), viewer.getProfileVersion(), InferenceClient.FEATURE_VERSION);
    }

    private boolean current(Map<Long, ActiveProfile> active, RoommateProfile profile) {
        ActiveProfile value = active.get(profile.getId());
        return value != null && value.version() == profile.getProfileVersion();
    }

    private Map<Long, ActiveProfile> activeProfiles() {
        return domain.jdbc.query("""
            SELECT p.id,p.profile_version,u.full_name,person.gender FROM roommate_profiles p JOIN users u ON u.id=p.tenant_id
            LEFT JOIN personal_profiles person ON person.user_id=u.id
            WHERE p.active=TRUE AND u.status='ACTIVE'
            """, rs -> {
                Map<Long, ActiveProfile> values = new HashMap<>();
                while (rs.next()) values.put(rs.getLong(1), new ActiveProfile(rs.getLong(2), rs.getString(3), rs.getString(4)));
                return values;
            });
    }

    private Map<Long,Map<Long,RoommateFeatures.Preference>> preferences() {
        return domain.jdbc.query("""
            SELECT l.*,c.value_type,c.code,c.name FROM profile_lifestyles l JOIN lifestyle_criteria c ON c.id=l.criterion_id
            JOIN roommate_profiles p ON p.id=l.profile_id WHERE c.active=TRUE AND p.active=TRUE
            ORDER BY l.profile_id,l.criterion_id
            """, rs -> {
                Map<Long,Map<Long,RoommateFeatures.Preference>> values = new HashMap<>();
                while (rs.next()) {
                    var pref = new RoommateFeatures.Preference(rs.getString("code"), rs.getString("name"), rs.getString("value_type"), parsePreference(rs.getString("self_value")),
                        parsePreference(rs.getString("preferred_value")), rs.getBoolean("is_mandatory"), rs.getInt("importance"));
                    values.computeIfAbsent(rs.getLong("profile_id"), ignored -> new LinkedHashMap<>())
                        .put(rs.getLong("criterion_id"), pref);
                }
                return values;
            });
    }

    private JsonNode parsePreference(String value) {
        if (value == null) return null;
        try { return mapper.readTree(value); }
        catch (com.fasterxml.jackson.core.JsonProcessingException e) { return null; }
    }
    @Transactional public ApiResponseDto<?> adminCreateCriterion(HttpServletRequest r,JsonNode b){accounts.requireAdminId(r);LifestyleCriterion c=new LifestyleCriterion();applyCriterion(c,b);return ok("POST",criterionData(criteria.save(c)));}
    @Transactional public ApiResponseDto<?> adminUpdateCriterion(HttpServletRequest r,Long id,JsonNode b){accounts.requireAdminId(r);LifestyleCriterion c=criteria.findById(id).orElseThrow(()->notFound("Không tìm thấy tiêu chí"));if(b.hasNonNull("valueType")&&!b.get("valueType").asText().equals(c.getValueType())&&domain.exists("SELECT id FROM profile_lifestyles WHERE criterion_id=?",id))throw conflict("Tạo tiêu chí mới để giữ nghĩa lịch sử");com.fasterxml.jackson.databind.node.ObjectNode merged=new com.fasterxml.jackson.databind.ObjectMapper().valueToTree(criterionData(c));b.fields().forEachRemaining(e->merged.set(e.getKey(),e.getValue()));applyCriterion(c,merged);return ok("PATCH",criterionData(criteria.save(c)));}
    public ApiResponseDto<?> requestList(HttpServletRequest r) {
        Long me = accounts.authenticatedUserId(r);
        String direction = r.getParameter("direction"), status = r.getParameter("status");
        List<RoommateRequest> all = requests.findBySenderIdOrReceiverIdOrderByIdDesc(me, me);
        List<RoommateRequest> visible = all.stream()
                .filter(invite -> status == null || status.equals(invite.getStatus()))
                .filter(invite -> direction == null || ("incoming".equals(direction)
                        ? invite.getReceiverId().equals(me) : invite.getSenderId().equals(me)))
                .toList();
        Set<Long> participantIds = new HashSet<>();
        for (RoommateRequest invite : visible) {
            participantIds.add(invite.getSenderId());
            participantIds.add(invite.getReceiverId());
        }
        Map<Long, String> names = new HashMap<>();
        users.findAllById(participantIds).forEach(user -> names.put(user.getId(), user.getFullName()));
        var items = visible.stream().map(invite -> {
            var data = requestData(invite);
            data.put("senderName", names.get(invite.getSenderId()));
            data.put("receiverName", names.get(invite.getReceiverId()));
            return data;
        }).toList();
        long incoming = all.stream().filter(invite -> invite.getReceiverId().equals(me)).count();
        long outgoing = all.stream().filter(invite -> invite.getSenderId().equals(me)).count();
        return ok("GET", Map.of("items", items, "counts", Map.of("incoming", incoming, "outgoing", outgoing)));
    }
    @Transactional
    public ApiResponseDto<?> sendRequest(HttpServletRequest r, JsonNode body) {
        Long sender = accounts.authenticatedUserId(r);
        Long receiver = longValue(body, "receiverId");
        if (sender.equals(receiver)) throw bad("Không thể gửi lời mời cho chính mình");
        String scenario = text(body, "scenario");
        if (!Set.of("SEARCH_TOGETHER", "JOIN_SYSTEM_ROOM", "JOIN_EXTERNAL_HOME").contains(scenario))
            throw bad("scenario không hợp lệ");
        lockProfileOwners(sender, receiver);
        requireActiveProfile(sender);
        requireActiveProfile(receiver);
        if (openRequest(sender, receiver).isPresent()) throw conflict("Hai người đã có kết nối đang mở");
        Long contractId = body.hasNonNull("targetContractId") ? body.get("targetContractId").asLong() : null;
        if (contractId != null && !domain.representative(contractId, sender) && !domain.representative(contractId, receiver))
            throw forbidden("Một trong hai bên phải là đại diện phòng");
        return ok("POST", requestData(saveRequest(sender, receiver, scenario, contractId, text(body, "message"))));
    }

    private RoommateRequest saveRequest(Long sender, Long receiver, String scenario, Long contractId, String message) {
        RoommateRequest invitation = new RoommateRequest();
        invitation.setSenderId(sender);
        invitation.setReceiverId(receiver);
        invitation.setScenario(scenario);
        invitation.setTargetContractId(contractId);
        invitation.setMessage(message);
        return requests.save(invitation);
    }
    @Transactional public ApiResponseDto<?> respond(HttpServletRequest r,Long id,JsonNode b){Long me=accounts.authenticatedUserId(r);domain.jdbc.queryForList("SELECT id FROM roommate_requests WHERE id=? FOR UPDATE",id);RoommateRequest x=request(id);if(!x.getReceiverId().equals(me))throw forbidden("Chỉ người nhận mới được phản hồi");if(!"PENDING".equals(x.getStatus()))throw conflict("Lời mời không còn chờ xử lý");String d=text(b,"decision");if(!Set.of("ACCEPT","REJECT").contains(d))throw bad("decision phải là ACCEPT hoặc REJECT");x.setStatus("ACCEPT".equals(d)?"ACCEPTED":"REJECTED");x.setRespondedAt(LocalDateTime.now(java.time.ZoneOffset.UTC).truncatedTo(java.time.temporal.ChronoUnit.MICROS));Map<String,Object> result=new LinkedHashMap<>();result.put("request",requestData(requests.save(x)));result.put("conversationId","ACCEPTED".equals(x.getStatus())?((Map<?,?>)messaging.roommateConversation(r,id).data()).get("id"):null);return ok("POST",result);}
    @Transactional public ApiResponseDto<?> cancel(HttpServletRequest r,Long id,JsonNode b){Long me=accounts.authenticatedUserId(r);RoommateRequest x=request(id);if(!x.getSenderId().equals(me))throw forbidden("Chỉ người gửi mới được hủy");if(!"PENDING".equals(x.getStatus()))throw conflict("Lời mời không còn chờ xử lý");x.setStatus("CANCELLED");return ok("POST",requestData(requests.save(x)));}
    @Transactional public ApiResponseDto<?> end(HttpServletRequest r,Long id,JsonNode b){Long me=accounts.authenticatedUserId(r);domain.jdbc.queryForList("SELECT id FROM roommate_requests WHERE id=? FOR UPDATE",id);RoommateRequest x=request(id);if(!x.getSenderId().equals(me)&&!x.getReceiverId().equals(me))throw forbidden("Không có quyền kết thúc kết nối");if(!"ACCEPTED".equals(x.getStatus())||x.getEndedAt()!=null)throw conflict("Kết nối đã kết thúc hoặc chưa được chấp nhận");x.setEndedAt(LocalDateTime.now(java.time.ZoneOffset.UTC).truncatedTo(java.time.temporal.ChronoUnit.MICROS));x.setEndReason(text(b,"reason"));return ok("POST",requestData(requests.save(x)));}
    private RoommateProfile my(HttpServletRequest r){Long id=accounts.authenticatedUserId(r);return profiles.findByTenantId(id).orElseThrow(()->notFound("Chưa tạo hồ sơ ở ghép"));}
    private void applyProfile(RoommateProfile p,JsonNode b,Long tenant){String h=text(b,"housingStatus");if(!Set.of("NO_ACCOMMODATION","IN_SYSTEM","EXTERNAL").contains(h))throw bad("housingStatus không hợp lệ");if(!b.hasNonNull("availableFrom"))throw bad("availableFrom là bắt buộc");try{p.setAvailableFrom(LocalDate.parse(text(b,"availableFrom")));}catch(Exception e){throw bad("availableFrom không hợp lệ");}p.setTenantId(tenant);p.setHousingStatus(h);List<Long> active=domain.jdbc.queryForList("SELECT id FROM room_tenants WHERE tenant_id=? AND status='ACTIVE'",Long.class,tenant);if(!active.isEmpty()){h="IN_SYSTEM";p.setHousingStatus(h);p.setCurrentRoomTenantId(active.get(0));}else{if("IN_SYSTEM".equals(h))throw bad("Không có lượt cư trú ACTIVE của bạn");p.setCurrentRoomTenantId(null);}p.setExternalContext("EXTERNAL".equals(h)?text(b,"externalContext"):null);p.setBudgetMin(decimal(b,"budgetMin"));p.setBudgetMax(decimal(b,"budgetMax"));p.setPreferredGender(text(b,"preferredGender"));p.setActive(b.path("active").asBoolean(false));if("IN_SYSTEM".equals(h)&&p.getCurrentRoomTenantId()==null)throw bad("IN_SYSTEM cần currentRoomTenantId");if(!"IN_SYSTEM".equals(h)&&p.getCurrentRoomTenantId()!=null)throw bad("Chỉ IN_SYSTEM mới có currentRoomTenantId");if(p.getBudgetMin()!=null&&p.getBudgetMin().signum()<0||p.getBudgetMax()!=null&&p.getBudgetMax().signum()<0)throw bad("Ngân sách không được âm");if(p.getBudgetMin()!=null&&p.getBudgetMax()!=null&&p.getBudgetMax().compareTo(p.getBudgetMin())<0)throw bad("budgetMax phải lớn hơn budgetMin");}
    private void validateValue(LifestyleCriterion criterion, JsonNode value, boolean self) {
        if (value == null) return;
        boolean valid = switch (criterion.getValueType()) {
            case "BOOLEAN" -> value.isBoolean();
            case "NUMBER" -> value.isNumber() && Double.isFinite(value.asDouble());
            case "TIME" -> value.isTextual() && value.asText().matches("([01][0-9]|2[0-3]):[0-5][0-9]");
            case "RANGE" -> (self && value.isNumber() && Double.isFinite(value.asDouble()))
                || value.isArray() && value.size() == 2 && value.get(0).isNumber() && value.get(1).isNumber()
                && Double.isFinite(value.get(0).asDouble()) && Double.isFinite(value.get(1).asDouble())
                && value.get(0).decimalValue().compareTo(value.get(1).decimalValue()) <= 0;
            case "CATEGORY" -> value.isTextual();
            default -> false;
        };
        if (!valid) throw bad("Giá trị không đúng kiểu tiêu chí " + criterion.getName());
        if (Set.of("CLEANLINESS", "NOISE_LEVEL").contains(criterion.getCode()) && "NUMBER".equals(criterion.getValueType())
                && (value.asDouble() != value.asInt() || value.asInt() < 1 || value.asInt() > 5))
            throw bad(criterion.getName() + " cần chọn mức từ 1 đến 5");
        if ("CATEGORY".equals(criterion.getValueType()) && criterion.getAllowedValues() != null) {
            JsonNode allowed = parsePreference(criterion.getAllowedValues());
            if (allowed == null || !allowed.isArray()) throw bad("Danh mục tiêu chí không hợp lệ");
            for (JsonNode option : allowed) if (option.equals(value)) return;
            throw bad("Giá trị ngoài danh mục của " + criterion.getName());
        }
    }
    private void applyCriterion(LifestyleCriterion c,JsonNode b){String code=text(b,"code"),name=text(b,"name"),cat=text(b,"category"),type=text(b,"valueType");if(code.isBlank()||name.isBlank()||cat.isBlank()||!Set.of("BOOLEAN","NUMBER","CATEGORY","TIME","RANGE").contains(type))throw bad("Thông tin tiêu chí không hợp lệ");c.setCode(code);c.setName(name);c.setCategory(cat);c.setValueType(type);if(b.has("allowedValues"))c.setAllowedValues(b.get("allowedValues").toString());if(b.has("active"))c.setActive(b.get("active").asBoolean());}
    private Optional<RoommateRequest> openRequest(Long first, Long second) {
        return requests.findBySenderIdOrReceiverIdOrderByIdDesc(first, first).stream()
            .filter(request -> (request.getSenderId().equals(second) || request.getReceiverId().equals(second))
                && ("PENDING".equals(request.getStatus()) || "ACCEPTED".equals(request.getStatus()) && request.getEndedAt() == null))
            .findFirst();
    }
    private void requireActiveProfile(Long id){profiles.findByTenantId(id).filter(RoommateProfile::isActive).orElseThrow(()->bad("Hai bên phải có hồ sơ ở ghép đang hoạt động"));}
    private RoommateRequest request(Long id){return requests.findById(id).orElseThrow(()->notFound("Không tìm thấy lời mời"));}
    private Map<String,Object> profileData(RoommateProfile p){Map<String,Object> m=new LinkedHashMap<>(publicProfileData(p));m.put("tenantId",p.getTenantId());m.put("profileVersion",p.getProfileVersion());m.put("currentRoomTenantId",p.getCurrentRoomTenantId());m.put("externalContext",p.getExternalContext());return m;}
    private Map<String,Object> publicProfileData(RoommateProfile p){Map<String,Object> m=new LinkedHashMap<>();m.put("id",p.getId());m.put("tenantId",p.getTenantId());m.put("housingStatus",p.getHousingStatus());m.put("availableFrom",p.getAvailableFrom());m.put("budgetMin",p.getBudgetMin());m.put("budgetMax",p.getBudgetMax());m.put("preferredLocation",p.getPreferredLocation());m.put("preferredAreaCode",p.getPreferredAreaCode());m.put("preferredGender",p.getPreferredGender());m.put("active",p.isActive());if("IN_SYSTEM".equals(p.getHousingStatus()))m.put("targetContractId",domain.jdbc.queryForList("SELECT contract_id FROM room_tenants WHERE id=? AND tenant_id=? AND status='ACTIVE'",Long.class,p.getCurrentRoomTenantId(),p.getTenantId()).stream().findFirst().orElse(null));return m;}
    private Map<String,Object> criterionData(LifestyleCriterion c){Map<String,Object> m=new LinkedHashMap<>();m.put("id",c.getId());m.put("code",c.getCode());m.put("name",c.getName());m.put("category",c.getCategory());m.put("valueType",c.getValueType());m.put("allowedValues",c.getAllowedValues());m.put("active",c.isActive());return m;}
    private Map<String,Object> lifestyleData(ProfileLifestyle x){Map<String,Object> m=new LinkedHashMap<>();m.put("id",x.getId());m.put("criterionId",x.getCriterionId());m.put("selfValue",x.getSelfValue());m.put("preferredValue",x.getPreferredValue());m.put("isMandatory",x.isMandatory());m.put("importance",x.getImportance());return m;}
    private Map<String,Object> requestData(RoommateRequest x){Map<String,Object> m=new LinkedHashMap<>();m.put("id",x.getId());m.put("senderId",x.getSenderId());m.put("receiverId",x.getReceiverId());m.put("scenario",x.getScenario());m.put("status",x.getStatus());m.put("message",Objects.toString(x.getMessage(),""));m.put("endedAt",x.getEndedAt());m.put("endReason",x.getEndReason());return m;}
    private BigDecimal decimal(JsonNode b,String k){if(!b.hasNonNull(k))return null;try{return new BigDecimal(b.get(k).asText());}catch(Exception e){throw bad(k+" không hợp lệ");}} private Long longValue(JsonNode b,String k){if(!b.hasNonNull(k))throw bad(k+" là bắt buộc");return b.get(k).asLong();} private String text(JsonNode b,String k){return b!=null&&b.hasNonNull(k)?b.get(k).asText():"";}
    private ApiResponseDto<?> ok(String m,Object d){return ApiResponseDto.ok("/api/v1",m,d);}private ResponseStatusException bad(String m){return new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,m);}private ResponseStatusException conflict(String m){return new ResponseStatusException(HttpStatus.CONFLICT,m);}private ResponseStatusException forbidden(String m){return new ResponseStatusException(HttpStatus.FORBIDDEN,m);}private ResponseStatusException notFound(String m){return new ResponseStatusException(HttpStatus.NOT_FOUND,m);}
}
