package com.troday.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.troday.api.catalog.RoommateAreas;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.integration.ai.InferenceClient;
import com.troday.api.recommendation.RoomVectors;
import com.troday.api.recommendation.RoommateFeatures;
import com.troday.api.recommendation.RoommateVectors;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.RoommateQueries;
import com.troday.api.repository.projection.RoommateFeaturesData.Preference;
import com.troday.api.repository.projection.RoommateServiceData.*;
import com.troday.api.support.JsonCodec;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.IntStream;

@Service
public class RoommateService {
    private final ResultPage pages;

    private final JsonCodec json;
    private final RoommateQueries queries;

    private static final int RERANK_WINDOW = 100;
    private static final String HYBRID_METHOD = "hybrid-cosine-lifestyle";
    private final double lifestyleWeight;
    private final DomainPolicy domain;
    private final InferenceClient inference;
    private final RoommateVectors vectors;
    private final ObjectMapper mapper;
    private final MessagingService messaging;
    private final RoommateProfileRepository profiles;
    private final LifestyleCriterionRepository criteria;
    private final ProfileLifestyleRepository lifestyles;
    private final RoommateRequestRepository requests;
    private final UserRepository users;

    public RoommateService(
            RoommateProfileRepository p,
            LifestyleCriterionRepository c,
            ProfileLifestyleRepository l,
            RoommateRequestRepository q,
            UserRepository users,
            JsonCodec json,
            RoommateQueries queries,
            DomainPolicy domain,
            InferenceClient inference,
            RoommateVectors vectors,
            ObjectMapper mapper,
            MessagingService messaging,
            ResultPage pages,
            @Value("${troday.ai.roommate-lifestyle-weight}") double lifestyleWeight) {
        if (!Double.isFinite(lifestyleWeight) || lifestyleWeight < 0 || lifestyleWeight > 1)
            throw new IllegalArgumentException("ROOMMATE_LIFESTYLE_WEIGHT must be between 0 and 1");
        this.lifestyleWeight = lifestyleWeight;
        profiles = p;
        criteria = c;
        lifestyles = l;
        requests = q;
        this.users = users;
        this.json = json;
        this.queries = queries;
        this.domain = domain;
        this.inference = inference;
        this.vectors = vectors;
        this.mapper = mapper;
        this.messaging = messaging;
        this.pages = pages;
    }

    public Map<String, Object> myProfile(OperationContext r) {
        return pages.apply(profileData(withCurrentStay(my(r))), r);
    }

    public Object areas(OperationContext r) {
        r.actor().requireUserId();
        return RoommateAreas.BY_CODE.values();
    }

    @Transactional
    public Map<String, ?> saveProfile(OperationContext r, JsonNode body) {
        Long tenant = r.actor().requireUserId();
        if (body == null || !body.isObject()) throw bad("JSON request là bắt buộc");
        lockProfileOwners(tenant, tenant);
        RoommateProfile profile = profiles.findByTenantId(tenant).orElseGet(RoommateProfile::new);
        boolean existing = profile.getId() != null;
        if (existing)
            domain.expectedVersion(r, body, "profileVersion", profile.getProfileVersion());
        if (body.hasNonNull("profileVersion")
                && !Objects.equals(
                        profile.getProfileVersion(), InputNumbers.id(body.get("profileVersion"), "profileVersion")))
            throw conflict("Phiên bản hồ sơ đã thay đổi");
        var code = body.path("preferredAreaCode");
        var area = code.isTextual() ? RoommateAreas.BY_CODE.get(code.textValue()) : null;
        if (area == null) throw bad("Vui lòng chọn khu vực từ danh sách.");
        List<ProfileLifestyle> changes =
                body.has("criteria") ? parseLifestyles(body.get("criteria")) : null;
        applyProfile(profile, body, tenant);
        profile.setPreferredAreaCode(area.code());
        profile.setPreferredLocation(area.label());
        if (existing) profile.setProfileVersion(profile.getProfileVersion() + 1);
        profile = profiles.saveAndFlush(profile);
        if (changes != null) replaceLifestyles(profile.getId(), changes);
        return profileData(profile);
    }

    public Map<String, Object> publicProfile(OperationContext r, Long id) {
        Long actor = r.actor().requireUserId();
        var profile = profiles.findById(id)
                .filter(p -> p.isActive() || p.getTenantId().equals(actor)
                        || queries.existsRoommateRequestsForPublicProfile(
                                p.getTenantId(), actor, actor, p.getTenantId()))
                .orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        return pages.apply(publicProfileData(withCurrentStay(profile)), r);
    }

    private RoommateProfile withCurrentStay(RoommateProfile profile) {
        var active = queries.findRoomTenantsForApplyProfile(profile.getTenantId());
        return profile.withCurrentStay(active.stream().findFirst().orElse(null));
    }

    public Map<String, Object> criterionList(OperationContext r) {
        r.actor().requireUserId();
        return pages.apply(
                criteria.findByActiveTrue().stream().map(this::criterionData).toList(), r);
    }

    public Map<String, Object> myLifestyles(OperationContext r) {
        return pages.apply(
                lifestyles.findByProfileId(my(r).getId()).stream()
                        .map(this::lifestyleData)
                        .toList(),
                r);
    }

    @Transactional
    public Map<String, ?> saveLifestyles(OperationContext r, JsonNode body) {
        Long tenant = r.actor().requireUserId();
        lockProfileOwners(tenant, tenant);
        RoommateProfile profile = my(r);
        if (body != null && body.hasNonNull("profileVersion"))
            domain.expectedVersion(r, body, "profileVersion", profile.getProfileVersion());
        List<ProfileLifestyle> changes =
                parseLifestyles(body == null ? null : body.get("criteria"));
        List<ProfileLifestyle> saved = replaceLifestyles(profile.getId(), changes);
        profile.setProfileVersion(profile.getProfileVersion() + 1);
        profiles.save(profile);
        return Map.of(
                "profileVersion",
                profile.getProfileVersion(),
                "items",
                saved.stream().map(this::lifestyleData).toList());
    }

    private List<ProfileLifestyle> parseLifestyles(JsonNode rows) {
        if (rows == null || !rows.isArray()) throw bad("criteria là bắt buộc");
        Set<Long> seen = new HashSet<>();
        List<ProfileLifestyle> values = new ArrayList<>();
        for (JsonNode row : rows) {
            Long id = longValue(row, "criterionId");
            LifestyleCriterion criterion =
                    criteria.findById(id)
                            .filter(LifestyleCriterion::isActive)
                            .orElseThrow(() -> bad("criterionId không hợp lệ"));
            if (!seen.add(id)) throw bad("Tiêu chí bị trùng");
            JsonNode self = row.hasNonNull("selfValue") ? row.get("selfValue") : null;
            JsonNode preferred =
                    row.hasNonNull("preferredValue") ? row.get("preferredValue") : null;
            if (self == null && preferred == null)
                throw bad("Mỗi tiêu chí cần giá trị bản thân hoặc mong muốn");
            validateValue(criterion, self, true);
            validateValue(criterion, preferred, false);
            int importance = row.has("importance") ? InputNumbers.integer(row.get("importance"), "Mức độ quan trọng") : 3;
            if (importance < 0 || importance > 5) throw bad("Mức độ quan trọng phải từ 0 đến 5");
            if (row.has("isMandatory") && !row.get("isMandatory").isBoolean())
                throw bad("Cờ bắt buộc phải là true hoặc false");
            boolean mandatory = row.path("isMandatory").asBoolean(false);
            if (mandatory && preferred == null)
                throw bad("Tiêu chí bắt buộc cần có giá trị mong muốn");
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

    private List<ProfileLifestyle> replaceLifestyles(
            Long profileId, List<ProfileLifestyle> values) {
        lifestyles.deleteByProfileId(profileId);
        lifestyles.flush();
        values.forEach(value -> value.setProfileId(profileId));
        return lifestyles.saveAll(values);
    }

    private void lockProfileOwners(Long first, Long second) {
        queries.lockUsersForLockProfileOwners(first, second);
    }

    private record Match(
            RoommateProfile profile,
            RoommateFeatures.Pair pair,
            String revision,
            Map<Long, Preference> preferences,
            RoommateVectors.ProfileVectors vectors) {}

    private record RankedMatch(Match match, double cosine, double hybridScore) {
        private static final Comparator<RankedMatch> ORDER =
                Comparator.comparingDouble(RankedMatch::hybridScore)
                        .reversed()
                        .thenComparing(
                                Comparator.comparingDouble(
                                                (RankedMatch row) -> row.match().pair().meanCoverage())
                                        .reversed())
                        .thenComparing(Comparator.comparingDouble(RankedMatch::cosine).reversed())
                        .thenComparingLong(row -> row.match().profile().getId());
    }

    public Object matches(OperationContext r) {
        var storedMine = my(r);
        if (!storedMine.isActive()) return pages.apply(List.of(), r);
        var active = activeProfiles();
        RoommateProfile mine = matchingProfile(active, storedMine);
        if (mine == null) return pages.apply(List.of(), r);
        var candidates =
                profiles.findByActiveTrue().stream()
                        .filter(p -> !p.getId().equals(mine.getId()))
                        .toList();
        var inputs = preferences();
        var first = inputs.getOrDefault(mine.getId(), Map.of());
        var viewer = RoommateVectors.profile(mine, first, active.get(mine.getId()).gender());
        var reviewed = reviewsBy(mine);
        boolean onlyLiked = "liked".equals(r.parameter("reviewed"));
        List<Match> matches = new ArrayList<>();
        for (var stored : candidates) {
            var candidate = matchingProfile(active, stored);
            if (candidate == null || !compatibleProfiles(active, mine, candidate)) continue;
            var second = inputs.getOrDefault(candidate.getId(), Map.of());
            if (RoommateFeatures.compatible(first, second)
                    && RoommateFeatures.compatible(second, first)) {
                var pair = RoommateFeatures.build(mine, candidate, first, second);
                String revision = feedbackRevision(mine, candidate, pair);
                Boolean vote = reviewed.get(revision);
                if (onlyLiked ? Boolean.TRUE.equals(vote) : vote == null) {
                    matches.add(
                            new Match(
                                    candidate,
                                    pair,
                                    revision,
                                    second,
                                    RoommateVectors.profile(
                                            candidate,
                                            second,
                                            active.get(candidate.getId()).gender())));
                }
            }
        }
        var similarity = vectors.compare(viewer, matches.stream().map(Match::vectors).toList());
        var shortlisted =
                IntStream.range(0, matches.size())
                        .mapToObj(index -> {
                            Match match = matches.get(index);
                            double cosine = similarity.scores().get(index);
                            return new RankedMatch(
                                    match, cosine, match.pair().hybridScore(cosine, lifestyleWeight));
                        })
                        .sorted(RankedMatch.ORDER)
                        .limit(onlyLiked ? matches.size() : RERANK_WINDOW)
                        .toList();
        var prediction =
                onlyLiked
                        ? Optional.<InferenceClient.Scores>empty()
                        : inference.scoreRoommates(
                                shortlisted.stream()
                                        .map(row -> row.match().pair().values())
                                        .toList());
        var latest = activeProfiles();
        // Gender and active tenancy may change without incrementing the roommate profile version.
        if (!active.get(mine.getId()).equals(latest.get(mine.getId())))
            return pages.apply(List.of(), r);
        var responses = new ArrayList<Map<String, Object>>();
        for (int i = 0; i < shortlisted.size(); i++) {
            var ranked = shortlisted.get(i);
            Match match = ranked.match();
            RoommateProfile candidate = match.profile();
            if (!active.get(candidate.getId()).equals(latest.get(candidate.getId()))) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            Map<String, Object> summary = publicProfileData(candidate);
            var person = latest.get(candidate.getId());
            summary.put("displayName", person.displayName());
            String gender = RoommateFeatures.genderCode(person.gender());
            if (Set.of("MALE", "FEMALE", "NON_BINARY").contains(gender))
                summary.put("gender", gender);
            summary.put(
                    "lifestyles",
                    match.preferences().values().stream()
                            .filter(p -> p.self() != null && !p.self().isNull())
                            .map(
                                    p ->
                                            Map.of(
                                                    "code", p.code(), "label", p.name(), "value",
                                                    p.self()))
                            .toList());
            summary.put(
                    "mandatoryCriteria",
                    match.preferences().values().stream()
                            .filter(Preference::mandatory)
                            .filter(p -> p.preferred() != null && !p.preferred().isNull())
                            .map(p -> Map.of("code", p.code(), "label", p.name(), "value", p.preferred()))
                            .toList());
            item.put("profile", summary);
            item.put(
                    "score",
                    prediction.isPresent()
                            ? prediction.get().values().get(i)
                            : ranked.hybridScore());
            item.put("similarity", ranked.cosine());
            item.put("hybridScore", ranked.hybridScore());
            item.put("embeddingVersion", similarity.version());
            item.put(
                    "algorithmVersion",
                    prediction.map(InferenceClient.Scores::version).orElse(HYBRID_METHOD + "-v1"));
            item.put("method", prediction.isPresent() ? "logistic-regression" : HYBRID_METHOD);
            // Show only the viewer's preferences, independently of the final ranking model.
            var viewerFit = match.pair().viewer();
            if (viewerFit.compared() > 0) {
                item.put("lifestyleFit", viewerFit.score());
                item.put("viewerLifestyleCoverage", viewerFit.coverage());
            }
            var explanations = new ArrayList<>(match.pair().explanations());
            explanations.addAll(RoommateFeatures.lifestyleReasons(first, match.preferences()));
            item.put("explanations", explanations);
            item.put("feedbackRevision", match.revision());
            responses.add(item);
        }
        // Without a model, preserve the shortlist order including coverage ties.
        if (prediction.isEmpty()) return responses;
        responses.sort(
                Comparator.<Map<String, Object>>comparingDouble(
                                item -> ((Number) item.get("score")).doubleValue())
                        .reversed()
                        .thenComparing(
                                Comparator.comparingDouble(
                                                (Map<String, Object> item) ->
                                                        ((Number) item.get("similarity"))
                                                                .doubleValue())
                                        .reversed())
                        .thenComparingLong(
                                item ->
                                        ((Number) ((Map<?, ?>) item.get("profile")).get("id"))
                                                .longValue()));
        return responses;
    }

    @Transactional
    public Map<String, ?> feedback(OperationContext r, Long profileId, JsonNode body) {
        if (body == null || !body.path("suitable").isBoolean())
            throw bad("Chọn phù hợp hoặc không phù hợp");
        boolean suitable = body.path("suitable").asBoolean();
        if (body.has("sendInvitation") && !body.path("sendInvitation").isBoolean())
            throw bad("sendInvitation phải là true hoặc false");
        boolean sendInvitation = body.path("sendInvitation").asBoolean(false);
        if (sendInvitation && !suitable) throw bad("Chỉ hồ sơ được chọn phù hợp mới gửi lời mời");
        Long actor = r.actor().requireUserId();
        Long peerOwner =
                Optional.ofNullable(queries.findRoommateProfilesForFeedback(profileId))
                        .orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        if (actor.equals(peerOwner)) throw bad("Chọn hồ sơ của người khác");
        lockProfileOwners(actor, peerOwner);
        var active = activeProfiles();
        var mine = matchingProfile(active, my(r));
        var storedPeer =
                profiles.findById(profileId).orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        var peer = matchingProfile(active, storedPeer);
        if (mine == null || peer == null) throw conflict("Hồ sơ không còn khả dụng");
        if (!compatibleProfiles(active, mine, peer))
            throw conflict("Giới tính hoặc tình trạng chỗ ở không còn phù hợp. Hãy tải lại gợi ý.");
        var inputs = preferences();
        var first = inputs.getOrDefault(mine.getId(), Map.of());
        var second = inputs.getOrDefault(peer.getId(), Map.of());
        if (!RoommateFeatures.compatible(first, second)
                || !RoommateFeatures.compatible(second, first))
            throw conflict("Tiêu chí bắt buộc đã thay đổi");
        var pair = RoommateFeatures.build(mine, peer, first, second);
        String revision = feedbackRevision(mine, peer, pair);
        if (!revision.equals(body.path("feedbackRevision").asText()))
            throw conflict("Hồ sơ đã thay đổi. Hãy tải lại gợi ý.");
        boolean isLow = mine.getId() < peer.getId();
        RoommateProfile low = isLow ? mine : peer, high = isLow ? peer : mine;
        boolean alreadyLiked = sendInvitation && Boolean.TRUE.equals(reviewsBy(mine).get(revision));
        int baseline =
                (int)
                        Math.round(
                                100
                                        * RoommateVectors.structured(
                                                RoommateVectors.profile(
                                                        mine,
                                                        first,
                                                        active.get(mine.getId()).gender()),
                                                RoommateVectors.profile(
                                                        peer,
                                                        second,
                                                        active.get(peer.getId()).gender())));
        queries.insertRoommatePairFeedbackForFeedback(
                low.getId(),
                high.getId(),
                low.getProfileVersion(),
                high.getProfileVersion(),
                InferenceClient.FEATURE_VERSION,
                revision,
                json.write(pair.values()),
                baseline,
                isLow ? suitable : null,
                isLow ? null : suitable);
        if (!sendInvitation) return Map.of("recorded", true);
        Optional<RoommateRequest> existing = openRequest(actor, peerOwner);
        if (existing.isPresent())
            return Map.of(
                    "recorded",
                    true,
                    "invitationStatus",
                    "ALREADY_OPEN",
                    "invitationId",
                    existing.get().getId());
        if (alreadyLiked) return Map.of("recorded", true);
        RoommateRequest invitation = inviteFromSwipe(mine, peer);
        return Map.of(
                "recorded", true, "invitationStatus", "SENT", "invitationId", invitation.getId());
    }

    private RoommateRequest inviteFromSwipe(RoommateProfile mine, RoommateProfile peer) {
        Long contractId =
                representativeContract(peer).or(() -> representativeContract(mine)).orElse(null);
        boolean external =
                "EXTERNAL".equals(peer.getHousingStatus())
                        || "EXTERNAL".equals(mine.getHousingStatus());
        String scenario =
                contractId != null
                        ? "JOIN_SYSTEM_ROOM"
                        : external ? "JOIN_EXTERNAL_HOME" : "SEARCH_TOGETHER";
        return saveRequest(
                mine.getTenantId(),
                peer.getTenantId(),
                scenario,
                contractId,
                "Chào bạn, mình thấy hồ sơ của bạn phù hợp và muốn trao đổi thêm về việc ở ghép.");
    }

    private Optional<Long> representativeContract(RoommateProfile profile) {
        if (!"IN_SYSTEM".equals(profile.getHousingStatus())
                || profile.getCurrentRoomTenantId() == null) return Optional.empty();
        return queries.findContractsForRepresentativeContract(profile);
    }

    private String feedbackRevision(
            RoommateProfile a, RoommateProfile b, RoommateFeatures.Pair pair) {
        RoommateProfile low = a.getId() < b.getId() ? a : b, high = low == a ? b : a;
        return RoomVectors.sha256(
                InferenceClient.FEATURE_VERSION
                        + ":"
                        + low.getId()
                        + ":"
                        + high.getId()
                        + ":"
                        + low.getProfileVersion()
                        + ":"
                        + high.getProfileVersion()
                        + ":"
                        + json.write(pair.values()));
    }

    private Map<String, Boolean> reviewsBy(RoommateProfile viewer) {
        return queries.findRoommatePairFeedbackForReviewsBy(
                viewer.getId(),
                viewer.getProfileVersion(),
                InferenceClient.FEATURE_VERSION,
                viewer.getId(),
                viewer.getProfileVersion(),
                InferenceClient.FEATURE_VERSION);
    }

    private RoommateProfile matchingProfile(Map<Long, ActiveProfile> active, RoommateProfile profile) {
        ActiveProfile value = active.get(profile.getId());
        if (!profile.isActive() || value == null || value.version() != profile.getProfileVersion())
            return null;
        return profile.withCurrentStay(value.activeStayId());
    }

    private boolean compatibleProfiles(
            Map<Long, ActiveProfile> active, RoommateProfile mine, RoommateProfile peer) {
        return RoommateFeatures.compatibleProfiles(
                mine, active.get(mine.getId()).gender(), peer, active.get(peer.getId()).gender());
    }

    private Map<Long, ActiveProfile> activeProfiles() {
        return queries.findRoommateProfilesForActiveProfiles();
    }

    private Map<Long, Map<Long, Preference>> preferences() {
        return queries.findProfileLifestylesForPreferences();
    }

    @Transactional
    public Map<String, ?> adminCreateCriterion(OperationContext r, JsonNode b) {
        r.actor().requireAdminId();
        LifestyleCriterion c = new LifestyleCriterion();
        applyCriterion(c, b);
        return criterionData(criteria.save(c));
    }

    @Transactional
    public Map<String, ?> adminUpdateCriterion(OperationContext r, Long id, JsonNode b) {
        r.actor().requireAdminId();
        LifestyleCriterion c =
                criteria.findById(id).orElseThrow(() -> notFound("Không tìm thấy tiêu chí"));
        if (b.hasNonNull("valueType")
                && !b.get("valueType").asText().equals(c.getValueType())
                && queries.existsProfileLifestylesForAdminUpdateCriterion(id))
            throw conflict("Tạo tiêu chí mới để giữ nghĩa lịch sử");
        ObjectNode merged = mapper.valueToTree(criterionData(c));
        b.fields().forEachRemaining(e -> merged.set(e.getKey(), e.getValue()));
        applyCriterion(c, merged);
        return criterionData(criteria.save(c));
    }

    public Map<String, Object> requestList(OperationContext r) {
        Long me = r.actor().requireUserId();
        String direction = r.parameter("direction"), status = r.parameter("status");
        List<RoommateRequest> all = requests.findBySenderIdOrReceiverIdOrderByIdDesc(me, me);
        List<RoommateRequest> visible =
                all.stream()
                        .filter(invite -> status == null || status.equals(invite.getStatus()))
                        .filter(
                                invite ->
                                        direction == null
                                                || ("incoming".equals(direction)
                                                        ? invite.getReceiverId().equals(me)
                                                        : invite.getSenderId().equals(me)))
                        .toList();
        Set<Long> participantIds = new HashSet<>();
        for (RoommateRequest invite : visible) {
            participantIds.add(invite.getSenderId());
            participantIds.add(invite.getReceiverId());
        }
        Map<Long, String> names = new HashMap<>();
        users.findAllById(participantIds)
                .forEach(user -> names.put(user.getId(), user.getFullName()));
        var items =
                visible.stream()
                        .map(
                                invite -> {
                                    var data = requestData(invite);
                                    data.put("senderName", names.get(invite.getSenderId()));
                                    data.put("receiverName", names.get(invite.getReceiverId()));
                                    return data;
                                })
                        .toList();
        long incoming = all.stream().filter(invite -> invite.getReceiverId().equals(me)).count();
        long outgoing = all.stream().filter(invite -> invite.getSenderId().equals(me)).count();
        return pages.apply(
                Map.of(
                        "items",
                        items,
                        "counts",
                        Map.of("incoming", incoming, "outgoing", outgoing)),
                r);
    }

    @Transactional
    public Map<String, ?> sendRequest(OperationContext r, JsonNode body) {
        Long sender = r.actor().requireUserId();
        Long receiver = longValue(body, "receiverId");
        if (sender.equals(receiver)) throw bad("Không thể gửi lời mời cho chính mình");
        String scenario = text(body, "scenario");
        if (!Set.of("SEARCH_TOGETHER", "JOIN_SYSTEM_ROOM", "JOIN_EXTERNAL_HOME").contains(scenario))
            throw bad("scenario không hợp lệ");
        lockProfileOwners(sender, receiver);
        requireActiveProfile(sender);
        requireActiveProfile(receiver);
        if (openRequest(sender, receiver).isPresent())
            throw conflict("Hai người đã có kết nối đang mở");
        Long contractId =
                body.hasNonNull("targetContractId") ? InputNumbers.id(body.get("targetContractId"), "targetContractId") : null;
        if (contractId != null
                && !domain.representative(contractId, sender)
                && !domain.representative(contractId, receiver))
            throw forbidden("Một trong hai bên phải là đại diện phòng");
        return requestData(
                saveRequest(sender, receiver, scenario, contractId, text(body, "message")));
    }

    private RoommateRequest saveRequest(
            Long sender, Long receiver, String scenario, Long contractId, String message) {
        RoommateRequest invitation = new RoommateRequest();
        invitation.setSenderId(sender);
        invitation.setReceiverId(receiver);
        invitation.setScenario(scenario);
        invitation.setTargetContractId(contractId);
        invitation.setMessage(message);
        return requests.save(invitation);
    }

    @Transactional
    public Map<String, ?> respond(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        queries.lockRoommateRequestsForRespond(id);
        RoommateRequest x = request(id);
        if (!x.getReceiverId().equals(me)) throw forbidden("Chỉ người nhận mới được phản hồi");
        if (!"PENDING".equals(x.getStatus())) throw conflict("Lời mời không còn chờ xử lý");
        String d = text(b, "decision");
        if (!Set.of("ACCEPT", "REJECT").contains(d))
            throw bad("decision phải là ACCEPT hoặc REJECT");
        x.setStatus("ACCEPT".equals(d) ? "ACCEPTED" : "REJECTED");
        x.setRespondedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("request", requestData(requests.save(x)));
        result.put(
                "conversationId",
                "ACCEPTED".equals(x.getStatus())
                        ? ((Map<?, ?>) messaging.roommateConversation(r, id)).get("id")
                        : null);
        return result;
    }

    @Transactional
    public Map<String, ?> cancel(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        RoommateRequest x = request(id);
        if (!x.getSenderId().equals(me)) throw forbidden("Chỉ người gửi mới được hủy");
        if (!"PENDING".equals(x.getStatus())) throw conflict("Lời mời không còn chờ xử lý");
        x.setStatus("CANCELLED");
        return requestData(requests.save(x));
    }

    @Transactional
    public Map<String, ?> end(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        queries.lockRoommateRequestsForEnd(id);
        RoommateRequest x = request(id);
        if (!x.getSenderId().equals(me) && !x.getReceiverId().equals(me))
            throw forbidden("Không có quyền kết thúc kết nối");
        if (!"ACCEPTED".equals(x.getStatus()) || x.getEndedAt() != null)
            throw conflict("Kết nối đã kết thúc hoặc chưa được chấp nhận");
        x.setEndedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        x.setEndReason(text(b, "reason"));
        return requestData(requests.save(x));
    }

    private RoommateProfile my(OperationContext r) {
        Long id = r.actor().requireUserId();
        return profiles.findByTenantId(id).orElseThrow(() -> notFound("Chưa tạo hồ sơ ở ghép"));
    }

    private void applyProfile(RoommateProfile p, JsonNode b, Long tenant) {
        String h = text(b, "housingStatus");
        if (!Set.of("NO_ACCOMMODATION", "IN_SYSTEM", "EXTERNAL").contains(h))
            throw bad("housingStatus không hợp lệ");
        if (!b.hasNonNull("availableFrom")) throw bad("availableFrom là bắt buộc");
        try {
            p.setAvailableFrom(LocalDate.parse(text(b, "availableFrom")));
        } catch (Exception e) {
            throw bad("availableFrom không hợp lệ");
        }
        p.setTenantId(tenant);
        p.setHousingStatus(h);
        List<Long> active = queries.findRoomTenantsForApplyProfile(tenant);
        if (!active.isEmpty()) {
            h = "IN_SYSTEM";
            p.setHousingStatus(h);
            p.setCurrentRoomTenantId(active.get(0));
        } else {
            if ("IN_SYSTEM".equals(h)) throw bad("Không có lượt cư trú ACTIVE của bạn");
            p.setCurrentRoomTenantId(null);
        }
        p.setExternalContext("EXTERNAL".equals(h) ? text(b, "externalContext") : null);
        p.setBudgetMin(decimal(b, "budgetMin"));
        p.setBudgetMax(decimal(b, "budgetMax"));
        String preferred = RoommateFeatures.genderCode(text(b, "preferredGender"));
        if ((b.hasNonNull("preferredGender") && !b.get("preferredGender").isTextual())
                || !Set.of("", "ANY", "MALE", "FEMALE", "NON_BINARY").contains(preferred))
            throw bad("Giới tính bạn ở ghép mong muốn không hợp lệ");
        p.setPreferredGender(preferred.isEmpty() ? "ANY" : preferred);
        p.setActive(b.path("active").asBoolean(false));
        if ("IN_SYSTEM".equals(h) && p.getCurrentRoomTenantId() == null)
            throw bad("IN_SYSTEM cần currentRoomTenantId");
        if (!"IN_SYSTEM".equals(h) && p.getCurrentRoomTenantId() != null)
            throw bad("Chỉ IN_SYSTEM mới có currentRoomTenantId");
        if (p.getBudgetMin() != null && p.getBudgetMin().signum() < 0
                || p.getBudgetMax() != null && p.getBudgetMax().signum() < 0)
            throw bad("Ngân sách không được âm");
        if (p.getBudgetMin() != null
                && p.getBudgetMax() != null
                && p.getBudgetMax().compareTo(p.getBudgetMin()) < 0)
            throw bad("budgetMax phải lớn hơn budgetMin");
    }

    private void validateValue(LifestyleCriterion criterion, JsonNode value, boolean self) {
        if (value == null) return;
        boolean valid =
                switch (criterion.getValueType()) {
                    case "BOOLEAN" -> value.isBoolean();
                    case "NUMBER" -> value.isNumber() && Double.isFinite(value.asDouble());
                    case "TIME" ->
                            value.isTextual()
                                    && value.asText().matches("([01][0-9]|2[0-3]):[0-5][0-9]");
                    case "RANGE" ->
                            (self && value.isNumber() && Double.isFinite(value.asDouble()))
                                    || value.isArray()
                                            && value.size() == 2
                                            && value.get(0).isNumber()
                                            && value.get(1).isNumber()
                                            && Double.isFinite(value.get(0).asDouble())
                                            && Double.isFinite(value.get(1).asDouble())
                                            && value.get(0)
                                                            .decimalValue()
                                                            .compareTo(value.get(1).decimalValue())
                                                    <= 0;
                    case "CATEGORY" -> value.isTextual();
                    default -> false;
                };
        if (!valid) throw bad("Giá trị không đúng kiểu tiêu chí " + criterion.getName());
        if (Set.of("CLEANLINESS", "NOISE_LEVEL").contains(criterion.getCode())
                && "NUMBER".equals(criterion.getValueType())
                && (value.asDouble() != value.asInt() || value.asInt() < 1 || value.asInt() > 5))
            throw bad(criterion.getName() + " cần chọn mức từ 1 đến 5");
        if ("CATEGORY".equals(criterion.getValueType()) && criterion.getAllowedValues() != null) {
            JsonNode allowed = parsePreference(criterion.getAllowedValues());
            if (allowed == null || !allowed.isArray()) throw bad("Danh mục tiêu chí không hợp lệ");
            for (JsonNode option : allowed) if (option.equals(value)) return;
            throw bad("Giá trị ngoài danh mục của " + criterion.getName());
        }
    }

    private void applyCriterion(LifestyleCriterion c, JsonNode b) {
        String code = text(b, "code"),
                name = text(b, "name"),
                cat = text(b, "category"),
                type = text(b, "valueType");
        if (code.isBlank()
                || name.isBlank()
                || cat.isBlank()
                || !Set.of("BOOLEAN", "NUMBER", "CATEGORY", "TIME", "RANGE").contains(type))
            throw bad("Thông tin tiêu chí không hợp lệ");
        c.setCode(code);
        c.setName(name);
        c.setCategory(cat);
        c.setValueType(type);
        if (b.has("allowedValues")) c.setAllowedValues(b.get("allowedValues").toString());
        if (b.has("active")) c.setActive(b.get("active").asBoolean());
    }

    private Optional<RoommateRequest> openRequest(Long first, Long second) {
        return requests.findBySenderIdOrReceiverIdOrderByIdDesc(first, first).stream()
                .filter(
                        request ->
                                (request.getSenderId().equals(second)
                                                || request.getReceiverId().equals(second))
                                        && ("PENDING".equals(request.getStatus())
                                                || "ACCEPTED".equals(request.getStatus())
                                                        && request.getEndedAt() == null))
                .findFirst();
    }

    private void requireActiveProfile(Long id) {
        profiles.findByTenantId(id)
                .filter(RoommateProfile::isActive)
                .orElseThrow(() -> bad("Hai bên phải có hồ sơ ở ghép đang hoạt động"));
    }

    private RoommateRequest request(Long id) {
        return requests.findById(id).orElseThrow(() -> notFound("Không tìm thấy lời mời"));
    }

    private Map<String, Object> profileData(RoommateProfile p) {
        Map<String, Object> m = new LinkedHashMap<>(publicProfileData(p));
        m.put("tenantId", p.getTenantId());
        m.put("profileVersion", p.getProfileVersion());
        m.put("currentRoomTenantId", p.getCurrentRoomTenantId());
        m.put("externalContext", p.getExternalContext());
        return m;
    }

    private Map<String, Object> publicProfileData(RoommateProfile p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("tenantId", p.getTenantId());
        m.put("housingStatus", p.getHousingStatus());
        m.put("availableFrom", p.getAvailableFrom());
        m.put("budgetMin", p.getBudgetMin());
        m.put("budgetMax", p.getBudgetMax());
        m.put("preferredLocation", p.getPreferredLocation());
        m.put("preferredAreaCode", p.getPreferredAreaCode());
        m.put("preferredGender", p.getPreferredGender());
        m.put("active", p.isActive());
        if ("IN_SYSTEM".equals(p.getHousingStatus()))
            m.put("targetContractId", queries.findRoomTenantsForPublicProfile(p));
        return m;
    }

    private Map<String, Object> criterionData(LifestyleCriterion c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("code", c.getCode());
        m.put("name", c.getName());
        m.put("category", c.getCategory());
        m.put("valueType", c.getValueType());
        m.put("allowedValues", c.getAllowedValues());
        m.put("active", c.isActive());
        return m;
    }

    private Map<String, Object> lifestyleData(ProfileLifestyle x) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", x.getId());
        m.put("criterionId", x.getCriterionId());
        m.put("selfValue", x.getSelfValue());
        m.put("preferredValue", x.getPreferredValue());
        m.put("isMandatory", x.isMandatory());
        m.put("importance", x.getImportance());
        return m;
    }

    private Map<String, Object> requestData(RoommateRequest x) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", x.getId());
        m.put("senderId", x.getSenderId());
        m.put("receiverId", x.getReceiverId());
        m.put("scenario", x.getScenario());
        m.put("status", x.getStatus());
        m.put("message", Objects.toString(x.getMessage(), ""));
        m.put("endedAt", x.getEndedAt());
        m.put("endReason", x.getEndReason());
        return m;
    }

    private BigDecimal decimal(JsonNode b, String k) {
        if (!b.hasNonNull(k)) return null;
        return InputNumbers.money(b.get(k), k);
    }

    private Long longValue(JsonNode b, String k) {
        if (!b.hasNonNull(k)) throw bad(k + " là bắt buộc");
        return InputNumbers.id(b.get(k), k);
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

    private JsonNode parsePreference(String value) {
        if (value == null) return null;
        try {
            return mapper.readTree(value);
        } catch (JsonProcessingException e) {
            return null;
        }
    }
}
