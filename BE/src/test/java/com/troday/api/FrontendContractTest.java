package com.troday.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.config.WebConfig;
import com.troday.api.controller.*;
import com.troday.api.dto.Actor;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.account.LoginRequest;
import com.troday.api.repository.jdbc.IdempotencyRepository;
import com.troday.api.security.SessionAuthenticator;
import com.troday.api.service.*;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

/** Real Spring/Jackson/controller contract; repositories and DB are out of scope. */
@WebMvcTest({
    AccountController.class,
    PostController.class,
    ViewingController.class,
    BillingController.class,
    MessagingController.class
})
@Import({
    WebConfig.class,
    com.troday.api.service.IdempotencyService.class,
    com.troday.api.config.FileRepresentationConfig.class
})
class FrontendContractTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @MockitoBean AccountService accounts;
    @MockitoBean PostService posts;
    @MockitoBean RoomSearchProfiles roomSearchProfiles;
    @MockitoBean ViewingService viewings;
    @MockitoBean BillingService billing;
    @MockitoBean MessagingService messaging;
    @MockitoBean IdempotencyRepository idempotency;
    @MockitoBean SessionAuthenticator authenticator;
    @MockitoBean com.troday.api.web.realtime.RealtimeHub hub;

    @org.junit.jupiter.api.BeforeEach
    void authenticatedIdentity() {
        when(authenticator.authenticate(anyString())).thenReturn(new Actor(7L, 1L, false));
    }

    @Test
    void retiredResidencyLinkEndpointsCannotExecuteOrReplayAnOldSuccess() throws Exception {
        for (String path :
                List.of(
                        "/api/v1/me/residency-links",
                        "/api/v1/contracts/1/members/2/account-invitations")) {
            for (boolean retry : List.of(false, true)) {
                var request = post(path).contentType("application/json").content("{}");
                if (retry) request.header("Idempotency-Key", "old-residency-invitation");
                mvc.perform(request)
                        .andExpect(status().isNotFound())
                        .andExpect(jsonPath("$.error.code").value("HTTP_404"));
            }
        }
        verifyNoInteractions(accounts, idempotency);
    }

    @Test
    void retiredServiceCatalogCannotExecuteOrReplayAnOldSuccess() throws Exception {
        mvc.perform(get("/api/v1/rental-services")).andExpect(status().isNotFound());
        for (boolean retry : List.of(false, true)) {
            var create =
                    post("/api/v1/admin/rental-services")
                            .contentType("application/json")
                            .content("{}");
            var update =
                    patch("/api/v1/admin/rental-services/1")
                            .contentType("application/json")
                            .content("{}");
            if (retry) {
                create.header("Idempotency-Key", "old-service-catalog");
                update.header("Idempotency-Key", "old-service-catalog");
            }
            mvc.perform(create).andExpect(status().isNotFound());
            mvc.perform(update).andExpect(status().isNotFound());
        }
        verifyNoInteractions(billing, idempotency);
    }

    @Test
    void loginUsesBackendEnvelopeAndStringId() throws Exception {
        doReturn(
                        Map.of(
                                "accessToken",
                                "test-access",
                                "refreshToken",
                                "test-refresh",
                                "user",
                                Map.of(
                                        "id",
                                        7L,
                                        "fullName",
                                        "Test tenant",
                                        "roles",
                                        List.of("TENANT"),
                                        "status",
                                        "ACTIVE")))
                .when(accounts)
                .login(any(LoginRequest.class));
        mvc.perform(
                        post("/api/v1/auth/login")
                                .contentType("application/json")
                                .content(
                                        "{\"identifier\":\"tenant@example.test\",\"password\":\"test-password\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.id").value("7"))
                .andExpect(jsonPath("$.data.refreshToken").value("test-refresh"))
                .andExpect(jsonPath("$.timestamp").isString())
                .andExpect(jsonPath("$.meta.requestId").isString());
    }

    @Test
    void postListUsesServerPaginationEnvelope() throws Exception {
        doReturn(
                        new com.troday.api.dto.PageResult<>(
                                        List.of(Map.of("id", 101L, "title", "Room")), 1, 20, 1)
                                .asMap())
                .when(posts)
                .explore(any(OperationContext.class));
        mvc.perform(get("/api/v1/posts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].id").value("101"))
                .andExpect(jsonPath("$.meta.pagination.page").value(1));
    }

    @Test
    void chatCursorPageKeepsAllMessagesReturnedByTheService() throws Exception {
        var latest = IntStream.rangeClosed(71, 101).mapToObj(id -> Map.of("id", id)).toList();
        doReturn(latest).when(messaging).messageList(any(OperationContext.class), eq(5L));
        mvc.perform(get("/api/v1/conversations/5/messages").param("limit", "31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(31))
                .andExpect(jsonPath("$.data[30].id").value("101"))
                .andExpect(jsonPath("$.meta.pagination").doesNotExist());
    }

    @Test
    void proposalReceivesTheFieldsTheFrontendSends() throws Exception {
        doReturn(Map.of("id", 1L))
                .when(viewings)
                .createProposal(any(OperationContext.class), any(JsonNode.class));
        String body =
                "{\"conversationId\":\"301\",\"roomId\":\"201\",\"startsAt\":\"2099-12-01T09:00:00+07:00\",\"durationMinutes\":60,\"clientRequestKey\":\"stable-request\"}";
        mvc.perform(
                        post("/api/v1/viewing-proposals")
                                .header("Authorization", "Bearer test")
                                .contentType("application/json")
                                .content(body))
                .andExpect(status().isCreated());
        ArgumentCaptor<JsonNode> captured = ArgumentCaptor.forClass(JsonNode.class);
        verify(viewings).createProposal(any(), captured.capture());
        assertThat(captured.getValue().get("clientRequestKey").asText())
                .isEqualTo("stable-request");
        assertThat(captured.getValue().get("startsAt").asText()).endsWith("+07:00");
    }

    @Test
    void invoiceAcceptsExplicitPayerAndLinePrice() throws Exception {
        doReturn(Map.of("id", 2L))
                .when(billing)
                .createInvoice(any(OperationContext.class), any(JsonNode.class));
        String body =
                "{\"contractId\":\"601\",\"payerRoomTenantId\":\"701\",\"billingPeriod\":\"2026-12-01\",\"dueDate\":\"2026-12-10\",\"items\":[{\"type\":\"RENT\",\"name\":\"Rent\",\"unit\":\"month\",\"quantity\":\"1\",\"unitPrice\":\"3800000.00\"}]}";
        mvc.perform(
                        post("/api/v1/invoices")
                                .header("Authorization", "Bearer test")
                                .contentType("application/json")
                                .content(body))
                .andExpect(status().isCreated());
        ArgumentCaptor<JsonNode> captured = ArgumentCaptor.forClass(JsonNode.class);
        verify(billing).createInvoice(any(), captured.capture());
        assertThat(captured.getValue().get("payerRoomTenantId").asText()).isEqualTo("701");
        assertThat(captured.getValue().get("items").get(0).get("unitPrice").asText())
                .isEqualTo("3800000.00");
    }

    @Test
    void webAndExpoOriginsCanPreflightAuthHeaders() throws Exception {
        for (String origin :
                List.of(
                        "http://localhost:5173",
                        "http://127.0.0.1:8082",
                        "http://localhost:4173")) {
            mvc.perform(
                            options("/api/v1/auth/refresh")
                                    .header("Origin", origin)
                                    .header("Access-Control-Request-Method", "POST")
                                    .header(
                                            "Access-Control-Request-Headers",
                                            "content-type,authorization,refresh-token"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));
        }
    }

    @Test
    void mobileWebCanReadRegistrationErrorsReturnedBeforeTheController() throws Exception {
        String origin = "http://localhost:8082";
        mvc.perform(
                        post("/api/v1/auth/register")
                                .header("Origin", origin)
                                .header("Idempotency-Key", "x".repeat(101))
                                .contentType("application/json")
                                .content("{}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(header().string("Access-Control-Allow-Origin", origin))
                .andExpect(jsonPath("$.error.message").value("Idempotency-Key không hợp lệ"));
        verify(accounts, never()).register(any());
    }

    @Test
    void unknownBrowserOriginsAreRejected() throws Exception {
        mvc.perform(
                        options("/api/v1/me")
                                .header("Origin", "https://unconfigured.example.test")
                                .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidLoginIsRejectedBeforeCallingTheService() throws Exception {
        mvc.perform(
                        post("/api/v1/auth/login")
                                .contentType("application/json")
                                .content("{\"identifier\":\"\",\"password\":\"\"}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error.fieldErrors.length()").value(2));
        verify(accounts, never()).login(any());
    }

    @Test
    void fileReferencesKeepTheirPublicUrlRepresentation() throws Exception {
        var internal = new com.troday.api.dto.file.FileLocation(8L, null);
        var external =
                new com.troday.api.dto.file.FileLocation(
                        null, "https://images.example.test/photo.png");
        doReturn(Map.of("id", 1L, "images", List.of(internal, external), "photoUrl", internal))
                .when(posts)
                .publicDetail(1L);
        mvc.perform(get("/api/v1/posts/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.images[0]").value("/api/v1/files/8/content"))
                .andExpect(
                        jsonPath("$.data.images[1]").value("https://images.example.test/photo.png"))
                .andExpect(jsonPath("$.data.photoUrl").value("/api/v1/files/8/content"));
    }

    @Test
    void invalidIdentityIsTranslatedIntoTheStandardErrorEnvelope() throws Exception {
        when(authenticator.authenticate("expired"))
                .thenThrow(
                        new com.troday.api.exception.DomainException(
                                com.troday.api.exception.Failure.UNAUTHENTICATED,
                                "Access token hết hạn"));
        mvc.perform(get("/api/v1/me").header("Authorization", "Bearer expired"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.message").value("Access token hết hạn"));
        verify(accounts, never()).me(any());
    }

    @Test
    void responseAdvicePreservesCursorListsWithoutApplyingPagination() throws Exception {
        var messages =
                java.util.stream.IntStream.rangeClosed(1, 31)
                        .mapToObj(id -> Map.of("id", id))
                        .toList();
        doReturn(messages).when(messaging).messageList(any(OperationContext.class), eq(5L));
        mvc.perform(get("/api/v1/conversations/5/messages").param("pageSize", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(31))
                .andExpect(jsonPath("$.meta.pagination").doesNotExist());
    }
}
