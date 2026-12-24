package com.troday.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import com.troday.api.dto.Actor;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.RoommateProfile;
import com.troday.api.exception.DomainException;
import com.troday.api.integration.ai.InferenceClient;
import com.troday.api.recommendation.RoommateFeatures;
import com.troday.api.recommendation.RoommateVectors;
import com.troday.api.repository.projection.RoommateFeaturesData.Preference;

import com.troday.api.repository.RoommateProfileRepository;
import com.troday.api.repository.jdbc.RoommateQueries;
import com.troday.api.repository.projection.RoommateServiceData.ActiveProfile;
import com.troday.api.service.ResultPage;
import com.troday.api.service.RoommateService;
import com.troday.api.support.JsonCodec;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.Optional;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

class RoommateMatchingTest {
    private final ObjectMapper mapper = new ObjectMapper();

    private Preference pref(String code, String type, Object self, Object wanted, int weight, boolean hard) {
        return new Preference(code, code, type, mapper.valueToTree(self), mapper.valueToTree(wanted), hard, weight);
    }

    @Test
    void requiredValuesMustBePresentAndExactEvenAtZeroWeight() {
        var a = Map.of(1L, pref("SMOKING", "CATEGORY", "Không hút", "Không hút", 0, true));
        var b = Map.of(1L, pref("SMOKING", "CATEGORY", "Không hút", "Thỉnh thoảng", 5, true));
        assertThat(RoommateFeatures.compatible(a, b)).isTrue();
        assertThat(RoommateFeatures.compatible(b, a)).isFalse();
        assertThat(RoommateFeatures.compatible(a, Map.of())).isFalse();
        var clean = Map.of(2L, pref("CLEANLINESS", "NUMBER", 4, 4, 3, true));
        assertThat(RoommateFeatures.compatible(clean, Map.of(2L,
                pref("CLEANLINESS", "NUMBER", 5, 4, 3, false)))).isFalse();
    }

    @Test
    void genderIsCheckedAgainstTheOtherPersonsActualGenderInBothDirections() {
        var a = new RoommateProfile();
        var b = new RoommateProfile();
        a.setHousingStatus("NO_ACCOMMODATION");
        b.setHousingStatus("EXTERNAL");
        a.setPreferredGender("ANY");
        assertThat(RoommateFeatures.compatibleProfiles(a, null, b, null)).isTrue();
        b.setPreferredGender("MALE");
        assertThat(RoommateFeatures.compatibleProfiles(a, null, b, "FEMALE")).isFalse();
        assertThat(RoommateFeatures.compatibleProfiles(a, "FEMALE", b, "FEMALE")).isFalse();
        a.setPreferredGender("FEMALE");
        assertThat(RoommateFeatures.compatibleProfiles(a, "Nam", b, " nữ ")).isTrue();
        assertThat(RoommateFeatures.compatibleProfiles(a, "MALE", b, "MALE")).isFalse();
        a.setPreferredGender("NON_BINARY");
        assertThat(RoommateFeatures.compatibleProfiles(a, "MALE", b, "NON_BINARY")).isTrue();
    }

    @Test
    void atLeastOnePersonMustBeSearchingForHousing() {
        var a = new RoommateProfile();
        var b = new RoommateProfile();
        var states = List.of("NO_ACCOMMODATION", "IN_SYSTEM", "EXTERNAL");
        for (var first : states) {
            a.setHousingStatus(first);
            for (var second : states) {
                b.setHousingStatus(second);
                assertThat(RoommateFeatures.compatibleProfiles(a, null, b, null))
                        .as("%s and %s", first, second)
                        .isEqualTo(first.equals("NO_ACCOMMODATION") || second.equals("NO_ACCOMMODATION"));
            }
        }
    }

    @Test
    void housingFollowsMoveInAndDepartureWithoutOverwritingTheSavedProfile() {
        var profile = new RoommateProfile();
        profile.setHousingStatus("EXTERNAL");
        profile.setExternalContext("Nhà cũ");
        var movedIn = profile.withCurrentStay(20L);
        assertThat(movedIn.getHousingStatus()).isEqualTo("IN_SYSTEM");
        assertThat(movedIn.getCurrentRoomTenantId()).isEqualTo(20L);
        assertThat(movedIn.getExternalContext()).isNull();
        var movedOut = movedIn.withCurrentStay(null);
        assertThat(movedOut.getHousingStatus()).isEqualTo("NO_ACCOMMODATION");
        assertThat(movedOut.getCurrentRoomTenantId()).isNull();
        assertThat(profile.getHousingStatus()).isEqualTo("EXTERNAL");
        assertThat(profile.getExternalContext()).isEqualTo("Nhà cũ");
    }

    @Test
    void filterBeforeRankingAndCheckAgainAtDisplayAndSwipe() {
        var profiles = mock(RoommateProfileRepository.class);
        var queries = mock(RoommateQueries.class);
        var vectors = mock(RoommateVectors.class);
        var inference = mock(InferenceClient.class);
        var service = new RoommateService(profiles, null, null, null, null, new JsonCodec(mapper),
                queries, null, inference, vectors, mapper, null, new ResultPage(mapper));
        var all = new ArrayList<RoommateProfile>();
        var active = new HashMap<Long, ActiveProfile>();
        for (long id = 1; id <= 6; id++) {
            all.add(mapper.convertValue(Map.of("id", id, "tenantId", id, "active", true,
                    "preferredGender", "FEMALE", "housingStatus", "NO_ACCOMMODATION"), RoommateProfile.class));
            active.put(id, new ActiveProfile(1, "User " + id, id == 2 ? "MALE" : "FEMALE",
                    id == 1 || id == 3 ? id : null));
        }
        all.get(5).setPreferredGender("ANY");
        active.put(6L, new ActiveProfile(1, "User 6", "Nữ", null));
        var latest = new HashMap<>(active);
        latest.put(4L, new ActiveProfile(1, "User 4", "MALE", null));
        latest.put(5L, new ActiveProfile(1, "User 5", "FEMALE", 5L));
        when(profiles.findByTenantId(1L)).thenReturn(Optional.of(all.get(0)));
        when(profiles.findByActiveTrue()).thenReturn(all);
        when(queries.findProfileLifestylesForPreferences()).thenReturn(Map.of(
                1L, Map.of(1L, pref("PETS", "BOOLEAN", false, null, 0, false)),
                6L, Map.of(1L, pref("PETS", "BOOLEAN", true, false, 0, true),
                           2L, pref("PRIVACY", "BOOLEAN", null, true, 5, false))));
        when(queries.findRoommateProfilesForActiveProfiles()).thenReturn(active).thenReturn(latest);
        when(vectors.compare(any(), anyList())).thenAnswer(invocation -> {
            assertThat(invocation.<List<?>>getArgument(1)).hasSize(3);
            return new RoommateVectors.Similarities("test", List.of(0.9, 0.8, 0.7));
        });
        var context = new OperationContext(new Actor(1L, null, false), Map.of(), null);
        var result = mapper.valueToTree(service.matches(context));
        assertThat(result.findValuesAsText("id")).containsExactly("6");
        assertThat(result.findValue("gender").asText()).isEqualTo("FEMALE");
        assertThat(result.findValue("preferredGender").asText()).isEqualTo("ANY");
        assertThat(result.findValue("mandatoryCriteria")).isEqualTo(mapper.valueToTree(
                List.of(Map.of("code", "PETS", "label", "PETS", "value", false))));
        assertThat(result.findValue("lifestyles").get(0).get("value").booleanValue()).isTrue();
        assertThat(all.get(0).getHousingStatus()).isEqualTo("NO_ACCOMMODATION");
        for (long id : List.of(4L, 5L)) {
            when(queries.findRoommateProfilesForFeedback(id)).thenReturn(id);
            when(profiles.findById(id)).thenReturn(Optional.of(all.get((int) id - 1)));
            var body = mapper.createObjectNode().put("suitable", true).put("sendInvitation", true);
            assertThatThrownBy(() -> service.feedback(context, id, body))
                    .isInstanceOf(DomainException.class)
                    .hasMessageContaining("Giới tính hoặc tình trạng chỗ ở");
        }
    }

    @Test
    void reportTable23WeightsAndCoverageRespectMissingAndZeroWeights() {
        var first = Map.of(
                1L, pref("CLEANLINESS", "NUMBER", null, 5, 5, false),
                2L, pref("NOISE_LEVEL", "NUMBER", null, 2, 4, false),
                3L, pref("SLEEP_TIME", "TIME", null, "23:30", 3, false),
                4L, pref("PRIVACY", "BOOLEAN", null, true, 4, false),
                5L, pref("PETS", "BOOLEAN", null, false, 0, false));
        var second = Map.of(
                1L, pref("CLEANLINESS", "NUMBER", 4, null, 0, false),
                2L, pref("NOISE_LEVEL", "NUMBER", 2, null, 0, false),
                3L, pref("SLEEP_TIME", "TIME", "00:42", null, 0, false),
                5L, pref("PETS", "BOOLEAN", true, null, 1, false));
        var a = new RoommateProfile();
        var b = new RoommateProfile();
        a.setPreferredAreaCode("01");
        b.setPreferredAreaCode("01");
        a.setBudgetMin(BigDecimal.valueOf(2));
        a.setBudgetMax(BigDecimal.valueOf(4));
        b.setBudgetMin(BigDecimal.valueOf(3));
        b.setBudgetMax(BigDecimal.valueOf(5));
        a.setAvailableFrom(LocalDate.of(2026, 12, 24));
        b.setAvailableFrom(a.getAvailableFrom().plusDays(6));
        a.setHousingStatus("IN_SYSTEM");
        b.setHousingStatus("NO_ACCOMMODATION");
        var pair = RoommateFeatures.build(a, b, first, second);
        assertThat(pair.viewer().score()).isCloseTo(10.45 / 12, within(1e-10));
        assertThat(pair.viewer().coverage()).isEqualTo(0.75);
        assertThat(pair.values()).containsExactly(1.0 / 3, 0, 1, 0, 0.8, 0, 1,
                pair.viewer().score() / 2, 0, 0.375, 3);
        var reverse = RoommateFeatures.build(b, a, second, first);
        assertThat(reverse.values()).containsExactly(pair.values());
        assertThat(reverse.viewer().compared()).isZero();
    }

    @Test
    void midnightAndStructuredCosineAreSymmetric() {
        var a = new RoommateProfile();
        var b = new RoommateProfile();
        var first = Map.of(1L, pref("SLEEP_TIME", "TIME", "23:30", "23:30", 5, false));
        var second = Map.of(1L, pref("SLEEP_TIME", "TIME", "00:30", "00:30", 5, false));
        var pair = RoommateFeatures.build(a, b, first, second);
        assertThat(pair.viewer().score()).isCloseTo(11.0 / 12, within(1e-10));
        var qa = RoommateVectors.profile(a, first, "MALE");
        var qb = RoommateVectors.profile(b, second, "FEMALE");
        var vectors = new RoommateVectors(new InferenceClient(mapper, ""));
        assertThat(vectors.compare(qa, List.of(qb)).scores()).containsExactly(RoommateVectors.structured(qb, qa));
    }

    @Test
    void reportTable27ReranksOnlyTop100AndRechecksVersions() {
        var profiles = mock(RoommateProfileRepository.class);
        var queries = mock(RoommateQueries.class);
        var vectors = mock(RoommateVectors.class);
        var inference = mock(InferenceClient.class);
        var service = new RoommateService(profiles, null, null, null, null, new JsonCodec(mapper),
                queries, null, inference, vectors, mapper, null, new ResultPage(mapper));
        var all = new ArrayList<RoommateProfile>();
        var active = new HashMap<Long, ActiveProfile>();
        for (long id = 1; id <= 102; id++) {
            var profile = mapper.convertValue(Map.of("id", id, "tenantId", id,
                    "active", true, "housingStatus", "NO_ACCOMMODATION"), RoommateProfile.class);
            all.add(profile);
            active.put(id, new ActiveProfile(1, "User " + id, null, null));
        }
        when(profiles.findByTenantId(1L)).thenReturn(Optional.of(all.get(0)));
        when(profiles.findByActiveTrue()).thenReturn(all);
        var latest = new HashMap<>(active);
        latest.put(8L, new ActiveProfile(2, "User 8", null, null));
        when(queries.findRoommateProfilesForActiveProfiles()).thenReturn(active).thenReturn(latest);
        var cosine = new ArrayList<>(List.of(0.92, 0.89, 0.86, 0.82, 0.79));
        cosine.addAll(Collections.nCopies(96, 0.50));
        when(vectors.compare(any(), anyList())).thenReturn(new RoommateVectors.Similarities("test", cosine));
        when(inference.scoreRoommates(anyList())).thenAnswer(invocation -> {
            List<double[]> rows = invocation.getArgument(0);
            assertThat(rows).hasSize(100).allSatisfy(row -> assertThat(row).hasSize(11));
            var scores = new ArrayList<>(List.of(0.81, 0.94, 0.88, 0.75, 0.68));
            scores.addAll(Collections.nCopies(95, 0.01));
            return Optional.of(new InferenceClient.Scores("logistic-test", scores));
        });
        var context = new OperationContext(new Actor(1L, null, false), Map.of(), null);
        var result = mapper.valueToTree(service.matches(context));
        var ids = result.findValues("id").stream().map(node -> node.asLong()).toList();
        assertThat(ids).hasSize(99).startsWith(3L, 4L, 2L, 5L, 6L, 7L, 9L)
                .doesNotContain(1L, 8L, 102L);
    }

    @Test
    void useOnlyCompatibleAndValidPredictionsEvenBelowClassificationThreshold() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var version = new AtomicReference<>("roommate-pair-v1");
        var calls = new AtomicInteger();
        var score = new AtomicReference<>(0.01);
        server.createContext("/health", exchange -> {
            var payload = mapper.writeValueAsBytes(Map.of(
                    "roommateModelVersion", "logistic-test", "roommateFeatureVersion", version.get()));
            exchange.sendResponseHeaders(200, payload.length);
            exchange.getResponseBody().write(payload);
            exchange.close();
        });
        server.createContext("/roommates/score", exchange -> {
            calls.incrementAndGet();
            var input = mapper.readTree(exchange.getRequestBody());
            var payload = mapper.writeValueAsBytes(Map.of("modelVersion", "logistic-test",
                    "scores", input.path("featureVersion").asText().equals(version.get())
                            ? List.of(score.get()) : List.of()));
            exchange.sendResponseHeaders(200, payload.length);
            exchange.getResponseBody().write(payload);
            exchange.close();
        });
        server.start();
        try {
            var client = new InferenceClient(mapper, "http://127.0.0.1:" + server.getAddress().getPort());
            var rows = List.of(new double[11]);
            assertThat(client.scoreRoommates(rows)).isEmpty();
            assertThat(calls.get()).isZero();
            version.set("roommate-pair-v2");
            assertThat(client.scoreRoommates(rows).orElseThrow().values()).containsExactly(0.01);
            score.set(1.01);
            assertThat(client.scoreRoommates(rows)).isEmpty();
        } finally {
            server.stop(0);
        }
    }
}
