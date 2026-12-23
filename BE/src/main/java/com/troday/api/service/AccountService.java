package com.troday.api.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.dto.AuditTarget;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.account.*;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.integration.verification.VerificationDelivery;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.AccountQueries;
import com.troday.api.repository.jdbc.VerificationAttemptRepository;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class AccountService {
    private final ResultPage pages;

    private final AccountQueries queries;

    private final DomainPolicy domain;
    private final VerificationDelivery delivery;
    private final VerificationAttemptRepository attempts;
    private final ObjectMapper mapper;
    private final UserRepository users;
    private final TenantRepository tenants;
    private final AdminRepository admins;
    private final AuthSessionRepository sessions;
    private final VerificationTokenRepository tokens;
    private final PersonalProfileRepository profiles;
    private final TenantIdentityVerificationRepository identityVerifications;
    private final LandlordVerificationRepository landlordVerifications;

    public AccountService(
            ObjectMapper mapper,
            UserRepository users,
            TenantRepository tenants,
            AdminRepository admins,
            AuthSessionRepository sessions,
            VerificationTokenRepository tokens,
            PersonalProfileRepository profiles,
            TenantIdentityVerificationRepository identityVerifications,
            LandlordVerificationRepository landlordVerifications,
            AccountQueries queries,
            DomainPolicy domain,
            VerificationDelivery delivery,
            VerificationAttemptRepository attempts,
            ResultPage pages) {
        this.mapper = mapper;
        this.users = users;
        this.tenants = tenants;
        this.admins = admins;
        this.sessions = sessions;
        this.tokens = tokens;
        this.profiles = profiles;
        this.identityVerifications = identityVerifications;
        this.landlordVerifications = landlordVerifications;

        this.queries = queries;
        this.domain = domain;
        this.delivery = delivery;
        this.attempts = attempts;
        this.pages = pages;
    }

    @Transactional
    public Map<String, ?> register(RegisterRequest r) {
        if (r == null
                || blank(r.fullName())
                || blank(r.password())
                || (blank(r.phoneNumber()) && blank(r.email())))
            throw bad("fullName, password và phoneNumber hoặc email là bắt buộc");
        if (r.password().length() < 10) throw bad("Mật khẩu cần ít nhất 10 ký tự");
        if (r.email() != null && users.findByEmail(r.email()).isPresent())
            throw conflict("Email đã được sử dụng");
        if (r.phoneNumber() != null && users.findByPhoneNumber(r.phoneNumber()).isPresent())
            throw conflict("Số điện thoại đã được sử dụng");
        User u = new User();
        u.setFullName(r.fullName());
        u.setEmail(r.email());
        u.setPhoneNumber(r.phoneNumber());
        u.setPasswordHash(hash(r.password()));
        u.setRole("TENANT");
        u = users.save(u);
        tenants.save(new Tenant(u.getId()));
        PersonalProfile profile = new PersonalProfile();
        profile.setUserId(u.getId());
        profiles.save(profile);
        return Map.of(
                "id",
                u.getId(),
                "fullName",
                u.getFullName(),
                "roles",
                List.of("TENANT"),
                "status",
                u.getStatus());
    }

    @Transactional
    public Map<String, ?> login(LoginRequest r) {
        User u = findIdentifier(r == null ? null : r.identifier());
        if (r == null || blank(r.password()) || !hash(r.password()).equals(u.getPasswordHash()))
            throw unauthorized("Thông tin đăng nhập không hợp lệ");
        if (!"ACTIVE".equals(u.getStatus())) throw conflict("Tài khoản không hoạt động");
        String access = UUID.randomUUID().toString(), refresh = UUID.randomUUID().toString();
        AuthSession s = new AuthSession();
        s.setUserId(u.getId());
        s.setSessionKey(access);
        s.setRefreshTokenHash(hash(refresh));
        s.setExpiresAt(
                LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS).plusDays(30));
        s.setLastSeenAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        sessions.save(s);
        return Map.of(
                "accessToken",
                access,
                "refreshToken",
                refresh,
                "expiresAt",
                s.getExpiresAt(),
                "user",
                userData(u));
    }

    public Map<String, Object> me(OperationContext req) {
        return pages.apply(userData(currentUser(req)), req);
    }

    @Transactional
    public Map<String, ?> updateProfile(OperationContext req, JsonNode body) {
        User u = currentUser(req);
        if (body == null || !body.isObject()) throw bad("Cần JSON object cho hồ sơ");
        Map<String, Integer> lengths =
                Map.of(
                        "fullName",
                        150,
                        "address",
                        500,
                        "gender",
                        30,
                        "occupation",
                        150,
                        "university",
                        200,
                        "bio",
                        10000);
        body.fields()
                .forEachRemaining(
                        field -> {
                            String key = field.getKey();
                            JsonNode value = field.getValue();
                            if ("avatarFileId".equals(key)) {
                                if (!value.isNull() && !value.asText().matches("[1-9][0-9]{0,18}"))
                                    throw bad("avatarFileId không hợp lệ");
                            } else if (!lengths.containsKey(key)
                                    || !value.isNull()
                                            && (!value.isTextual()
                                                    || value.asText().length() > lengths.get(key)))
                                throw bad(key + " không hợp lệ");
                        });
        if (body.has("fullName")
                && (body.get("fullName").isNull() || body.get("fullName").asText().isBlank()))
            throw bad("Họ tên không được trống");
        if (body != null && body.hasNonNull("fullName") && !blank(body.get("fullName").asText())) {
            u.setFullName(body.get("fullName").asText());
            users.save(u);
        }
        PersonalProfile p = profiles.findByUserId(u.getId()).orElseGet(PersonalProfile::new);
        p.setUserId(u.getId());
        if (body != null) {
            if (body.hasNonNull("avatarFileId")) {
                Long fid = InputNumbers.id(body.get("avatarFileId"), "avatarFileId");
                domain.activeFile(fid, u.getId(), "AVATAR");
                p.setAvatarFileId(fid);
            }
            if (body.has("address")) p.setAddress(body.get("address").asText());
            if (body.has("gender")) p.setGender(body.get("gender").asText());
            if (body.has("occupation")) p.setOccupation(body.get("occupation").asText());
            if (body.has("university")) p.setUniversity(body.get("university").asText());
            if (body.has("bio")) p.setBio(body.get("bio").asText());
        }
        profiles.save(p);
        return profileData(u, p);
    }

    @Transactional
    public Map<String, ?> updateSettings(OperationContext req, JsonNode body) {
        User u = currentUser(req);
        if (body != null) {
            for (String key : List.of("inAppEnabled", "emailEnabled", "pushEnabled"))
                if (body.has(key) && !body.get(key).isBoolean())
                    throw bad(key + " phải là boolean");
            if (body.has("inAppEnabled")) u.setInAppEnabled(body.get("inAppEnabled").asBoolean());
            if (body.has("emailEnabled")) u.setEmailEnabled(body.get("emailEnabled").asBoolean());
            if (body.has("pushEnabled")) u.setPushEnabled(body.get("pushEnabled").asBoolean());
        }
        users.save(u);
        return Map.of(
                "inAppEnabled",
                u.isInAppEnabled(),
                "emailEnabled",
                u.isEmailEnabled(),
                "pushEnabled",
                u.isPushEnabled());
    }

    @Transactional
    public Object submitIdentity(OperationContext req, VerificationRequest r) {
        User u = currentUser(req);
        if (!tenants.existsById(u.getId())) throw forbidden("Tài khoản không có vai trò tenant");
        if (r == null || blank(r.identityNumber()) || r.identityFileId() == null)
            throw bad("identityNumber và identityFileId là bắt buộc");
        domain.activeFile(r.identityFileId(), u.getId(), "IDENTITY");
        if (identityVerifications.existsByTenantIdAndStatus(u.getId(), "PENDING"))
            throw conflict("Đã có hồ sơ đang chờ");
        TenantIdentityVerification v = new TenantIdentityVerification();
        v.setTenantId(u.getId());
        v.setIdentityNumber(r.identityNumber());
        v.setIdentityFileId(r.identityFileId());
        return identityVerifications.save(v);
    }

    public Map<String, Object> identityHistory(OperationContext req) {
        return pages.apply(
                identityVerifications
                        .findByTenantIdOrderByCreatedAtDesc(currentUser(req).getId())
                        .stream()
                        .map(this::verificationData)
                        .toList(),
                req);
    }

    @Transactional
    public Object withdrawIdentity(OperationContext req, Long id) {
        TenantIdentityVerification v =
                identityVerifications
                        .findById(id)
                        .orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        if (!v.getTenantId().equals(currentUser(req).getId())) throw forbidden("Không có quyền");
        if (!"PENDING".equals(v.getStatus())) throw conflict("Hồ sơ không còn chờ");
        v.setStatus("WITHDRAWN");
        return identityVerifications.save(v);
    }

    @Transactional
    public Object submitLandlord(OperationContext req, VerificationRequest r) {
        User u = currentUser(req);
        if (r == null || blank(r.identityNumber()) || r.identityFileId() == null)
            throw bad("identityNumber và identityFileId là bắt buộc");
        domain.activeFile(r.identityFileId(), u.getId(), "IDENTITY");
        if (landlordVerifications.existsByApplicantUserIdAndStatus(u.getId(), "PENDING"))
            throw conflict("Đã có hồ sơ đang chờ");
        LandlordVerification v = new LandlordVerification();
        v.setApplicantUserId(u.getId());
        v.setIdentityNumber(r.identityNumber());
        v.setIdentityFileId(r.identityFileId());
        return landlordVerifications.save(v);
    }

    public Map<String, Object> landlordHistory(OperationContext req) {
        return pages.apply(
                landlordVerifications
                        .findByApplicantUserIdOrderByCreatedAtDesc(currentUser(req).getId())
                        .stream()
                        .map(this::verificationData)
                        .toList(),
                req);
    }

    @Transactional
    public Object withdrawLandlord(OperationContext req, Long id) {
        LandlordVerification v =
                landlordVerifications
                        .findById(id)
                        .orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        if (!v.getApplicantUserId().equals(currentUser(req).getId()))
            throw forbidden("Không có quyền");
        if (!"PENDING".equals(v.getStatus())) throw conflict("Hồ sơ không còn chờ");
        v.setStatus("WITHDRAWN");
        return landlordVerifications.save(v);
    }

    public Map<String, Object> adminIdentityList(OperationContext req) {
        requireAdmin(req);
        return pages.apply(
                identityVerifications.findAll().stream().map(this::verificationData).toList(), req);
    }

    public Map<String, Object> adminIdentity(OperationContext req, Long id) {
        requireAdmin(req);
        return pages.apply(
                identityVerifications
                        .findById(id)
                        .map(this::verificationData)
                        .orElseThrow(() -> notFound("Không tìm thấy hồ sơ")),
                req);
    }

    @Transactional
    public Map<String, ?> adminIdentityDecision(OperationContext req, Long id, JsonNode body) {
        Admin a = requireAdmin(req);
        queries.lockTenantIdentityVerificationsForAdminIdentityDecision(id);
        TenantIdentityVerification v =
                identityVerifications
                        .findById(id)
                        .orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        DecisionRequest d = read(body, DecisionRequest.class);
        if ("APPROVE".equals(d.decision()) && !body.path("evidenceChecked").asBoolean())
            throw bad("Cần xác nhận đã xem minh chứng");
        if ("REJECT".equals(d.decision()) && body.path("reason").asText().isBlank())
            throw bad("Cần lý do từ chối");
        decide(d == null ? null : d.decision(), v.getStatus());
        v.setStatus("APPROVE".equals(d.decision()) ? "APPROVED" : "REJECTED");
        v.setRejectionReason(
                "REJECTED".equals(v.getStatus()) ? body.path("reason").asText() : null);
        v.setReviewedById(a.getId());
        v.setReviewedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        identityVerifications.saveAndFlush(v);
        queries.updateTenantIdentityVerificationsForAdminIdentityDecision(
                "REJECTED".equals(v.getStatus()) ? body.path("reason").asText() : null, id);
        domain.audit(
                a.getId(),
                AuditTarget.TENANT_VERIFICATION,
                id,
                "VERIFICATION_" + d.decision(),
                body.path("reason").asText(),
                Map.of("status", "PENDING"),
                Map.of("status", v.getStatus()));
        domain.notifyUser(
                v.getTenantId(),
                "VERIFICATION_DECISION",
                "VERIFICATION",
                id,
                "Hồ sơ đã được xử lý",
                v.getStatus(),
                "verification:tenant_identity_verifications:" + id);
        return verificationData(v);
    }

    public Map<String, Object> adminLandlordList(OperationContext req) {
        requireAdmin(req);
        return pages.apply(
                landlordVerifications.findAll().stream().map(this::verificationData).toList(), req);
    }

    public Map<String, Object> adminLandlord(OperationContext req, Long id) {
        requireAdmin(req);
        return pages.apply(
                landlordVerifications
                        .findById(id)
                        .map(this::verificationData)
                        .orElseThrow(() -> notFound("Không tìm thấy hồ sơ")),
                req);
    }

    @Transactional
    public Map<String, ?> adminLandlordDecision(OperationContext req, Long id, JsonNode body) {
        Admin a = requireAdmin(req);
        queries.lockLandlordVerificationsForAdminLandlordDecision(id);
        LandlordVerification v =
                landlordVerifications
                        .findById(id)
                        .orElseThrow(() -> notFound("Không tìm thấy hồ sơ"));
        DecisionRequest d = read(body, DecisionRequest.class);
        if ("APPROVE".equals(d.decision()) && !body.path("evidenceChecked").asBoolean())
            throw bad("Cần xác nhận đã xem minh chứng");
        if ("REJECT".equals(d.decision()) && body.path("reason").asText().isBlank())
            throw bad("Cần lý do từ chối");
        decide(d == null ? null : d.decision(), v.getStatus());
        v.setStatus("APPROVE".equals(d.decision()) ? "APPROVED" : "REJECTED");
        v.setRejectionReason(
                "REJECTED".equals(v.getStatus()) ? body.path("reason").asText() : null);
        v.setReviewedById(a.getId());
        v.setReviewedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        if ("APPROVED".equals(v.getStatus())) {
            queries.insertLandlordsForAdminLandlordDecision(v.getApplicantUserId());
            User applicant = users.findById(v.getApplicantUserId()).orElseThrow();
            applicant.setRole("LANDLORD");
            users.save(applicant);
        }
        landlordVerifications.saveAndFlush(v);
        queries.updateLandlordVerificationsForAdminLandlordDecision(
                "REJECTED".equals(v.getStatus()) ? body.path("reason").asText() : null, id);
        domain.audit(
                a.getId(),
                AuditTarget.LANDLORD_VERIFICATION,
                id,
                "VERIFICATION_" + d.decision(),
                body.path("reason").asText(),
                Map.of("status", "PENDING"),
                Map.of("status", v.getStatus()));
        domain.notifyUser(
                v.getApplicantUserId(),
                "VERIFICATION_DECISION",
                "VERIFICATION",
                id,
                "Hồ sơ đã được xử lý",
                v.getStatus(),
                "verification:landlord_verifications:" + id);
        return verificationData(v);
    }

    @Transactional
    public Object refresh(String token) {
        AuthSession s =
                sessions.findAll().stream()
                        .filter(
                                x ->
                                        x.getRefreshTokenHash() != null
                                                && x.getRefreshTokenHash().equals(hash(token)))
                        .findFirst()
                        .orElseThrow(() -> unauthorized("Refresh token không hợp lệ"));
        if (s.getRevokedAt() != null
                || s.getExpiresAt()
                        .isBefore(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS)))
            throw unauthorized("Refresh token hết hạn");
        s.setRevokedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        s.setRevocationReason("ROTATED");
        sessions.save(s);
        return loginForUser(users.findById(s.getUserId()).orElseThrow());
    }

    @Transactional
    public Map<String, ?> logout(OperationContext req) {
        AuthSession s = currentSession(req);
        s.setRevokedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        s.setRevocationReason("LOGOUT");
        sessions.save(s);
        return Map.of("revoked", true);
    }

    public Map<String, Object> sessionList(OperationContext req) {
        AuthSession c = currentSession(req);
        return pages.apply(
                sessions.findByUserIdOrderByCreatedAtDesc(c.getUserId()).stream()
                        .map(
                                s ->
                                        Map.of(
                                                "id",
                                                s.getId(),
                                                "createdAt",
                                                s.getCreatedAt(),
                                                "expiresAt",
                                                s.getExpiresAt(),
                                                "revokedAt",
                                                Objects.toString(s.getRevokedAt(), ""),
                                                "isCurrent",
                                                s.getId().equals(c.getId())))
                        .toList(),
                req);
    }

    @Transactional
    public Map<String, ?> revokeSession(OperationContext req, Long id) {
        AuthSession c = currentSession(req);
        AuthSession s = sessions.findById(id).orElseThrow(() -> notFound("Không tìm thấy phiên"));
        if (!s.getUserId().equals(c.getUserId())) throw forbidden("Không có quyền");
        s.setRevokedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        s.setRevocationReason("USER_REVOKED");
        sessions.save(s);
        return Map.of("id", id, "revoked", true);
    }

    @Transactional
    public Object phoneVerification(OperationContext req, PhoneVerificationRequest r) {
        User u = currentUser(req);
        if (r == null || blank(r.phoneNumber()) || !r.phoneNumber().matches("\\+?[0-9]{9,15}"))
            throw bad("Số điện thoại không hợp lệ");
        return createToken(u, "PHONE_VERIFICATION", r.phoneNumber());
    }

    @Transactional
    public Map<String, ?> confirmPhone(OperationContext req, PhoneVerificationRequest r) {
        User u = currentUser(req);
        VerificationToken verified =
                tokens.findBySelector(r.selector()).orElseThrow(() -> bad("Mã không hợp lệ"));
        if (!Objects.equals(verified.getUserId(), u.getId())
                || !Objects.equals(verified.getTargetValue(), r.phoneNumber()))
            throw forbidden("Mã xác minh không thuộc tài khoản hoặc số điện thoại này");
        consume(r.selector(), r.code(), "PHONE_VERIFICATION");
        u.setPhoneNumber(verified.getTargetValue());
        u.setPhoneVerifiedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        users.save(u);
        return Map.of("phoneNumber", u.getPhoneNumber(), "phoneVerifiedAt", u.getPhoneVerifiedAt());
    }

    @Transactional
    public Object passwordReset(PasswordResetRequest r) {
        return createToken(findIdentifier(r.identifier()), "PASSWORD_RESET_OTP", r.identifier());
    }

    @Transactional
    public Object passwordResetVerify(PasswordResetRequest r) {
        VerificationToken t = consume(r.selector(), r.code(), "PASSWORD_RESET_OTP");
        return createToken(
                users.findById(t.getUserId()).orElseThrow(), "PASSWORD_RESET_GRANT", null);
    }

    @Transactional
    public Map<String, ?> passwordResetComplete(PasswordResetRequest r) {
        if (r == null
                || blank(r.resetGrant())
                || blank(r.newPassword())
                || r.newPassword().length() < 10)
            throw bad("Cần quyền đặt lại và mật khẩu ít nhất 10 ký tự");
        VerificationToken t =
                consume(
                        r.resetGrant().split(":", 2)[0],
                        r.resetGrant().contains(":") ? r.resetGrant().split(":", 2)[1] : "",
                        "PASSWORD_RESET_GRANT");
        User u = users.findById(t.getUserId()).orElseThrow();
        if (blank(r.newPassword()) || r.newPassword().length() < 10)
            throw bad("Mật khẩu mới là bắt buộc");
        u.setPasswordHash(hash(r.newPassword()));
        users.save(u);
        for (AuthSession session : sessions.findByUserIdOrderByCreatedAtDesc(u.getId())) {
            session.setRevokedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
            session.setRevocationReason("PASSWORD_RESET");
            sessions.save(session);
        }
        return Map.of("passwordChanged", true);
    }

    /** Shared authentication helpers for domain services. */
    public Long authenticatedUserId(OperationContext context) {
        return context.actor().requireUserId();
    }

    public Long requireAdminId(OperationContext context) {
        return context.actor().requireAdminId();
    }

    private Map<String, ?> createToken(User u, String purpose, String target) {
        if (queries.existsVerificationTokensForCreateToken(u.getId(), purpose))
            throw new DomainException(
                    Failure.RATE_LIMITED, "Vui lòng chờ 60 giây trước khi yêu cầu mã mới");
        String raw =
                purpose.endsWith("GRANT")
                        ? UUID.randomUUID().toString()
                        : String.format("%06d", new SecureRandom().nextInt(1000000));
        VerificationToken t = new VerificationToken();
        t.setUserId(u.getId());
        t.setSelector(UUID.randomUUID().toString());
        t.setTokenHash(hash(raw));
        t.setPurpose(purpose);
        t.setTargetValue(target);
        t.setExpiresAt(
                LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS).plusMinutes(15));
        tokens.save(t);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("selector", t.getSelector());
        out.put("expiresAt", t.getExpiresAt());
        out.put("retryAfterSeconds", 60);
        if (purpose.endsWith("GRANT")) out.put("resetGrant", t.getSelector() + ":" + raw);
        else delivery.deliver(u.getId(), target, purpose, raw);
        return out;
    }

    private VerificationToken consume(String selector, String raw, String purpose) {
        if (blank(selector) || blank(raw)) throw bad("selector và code/token là bắt buộc");
        VerificationToken t =
                tokens.findBySelector(selector).orElseThrow(() -> bad("Token không hợp lệ"));
        if (!purpose.equals(t.getPurpose())
                || t.getConsumedAt() != null
                || t.getExpiresAt().isBefore(LocalDateTime.now(ZoneOffset.UTC)))
            throw bad("Token không hợp lệ hoặc đã hết hạn");
        if (queries.existsVerificationTokensForConsume(t.getId()))
            throw new DomainException(Failure.RATE_LIMITED, "Đã vượt số lần thử mã xác minh");
        if (!hash(raw).equals(t.getTokenHash())) {
            attempts.failed(t.getId());
            throw bad("Mã xác minh không hợp lệ");
        }
        if (queries.updateVerificationTokensForConsume(t.getId()) != 1)
            throw conflict("Mã đã được sử dụng");
        return t;
    }

    private Map<String, ?> loginForUser(User u) {
        if (!"ACTIVE".equals(u.getStatus())) throw unauthorized("Tài khoản không hoạt động");
        String key = UUID.randomUUID().toString(), refresh = UUID.randomUUID().toString();
        AuthSession s = new AuthSession();
        s.setUserId(u.getId());
        s.setSessionKey(key);
        s.setRefreshTokenHash(hash(refresh));
        s.setExpiresAt(
                LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS).plusDays(30));
        s.setLastSeenAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        sessions.save(s);
        return Map.of(
                "accessToken",
                key,
                "refreshToken",
                refresh,
                "expiresAt",
                s.getExpiresAt(),
                "user",
                userData(u));
    }

    private User currentUser(OperationContext r) {
        User u =
                users.findById(currentSession(r).getUserId())
                        .orElseThrow(() -> unauthorized("Tài khoản không tồn tại"));
        if (!"ACTIVE".equals(u.getStatus()))
            throw unauthorized("Tài khoản đã bị khóa hoặc ngừng hoạt động");
        return u;
    }

    private AuthSession currentSession(OperationContext context) {
        context.actor().requireUserId();
        return sessions.findById(context.actor().sessionId())
                .orElseThrow(() -> unauthorized("Phiên không tồn tại"));
    }

    private Admin requireAdmin(OperationContext context) {
        return admins.findById(context.actor().requireAdminId())
                .orElseThrow(() -> forbidden("Chỉ admin mới được phép"));
    }

    private User findIdentifier(String id) {
        if (blank(id)) throw bad("identifier là bắt buộc");
        return (id.contains("@") ? users.findByEmail(id) : users.findByPhoneNumber(id))
                .orElseThrow(() -> unauthorized("Tài khoản không tồn tại"));
    }

    private Map<String, Object> userData(User u) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", u.getId());
        out.put("fullName", u.getFullName());
        out.put("email", Objects.toString(u.getEmail(), ""));
        out.put("phoneNumber", Objects.toString(u.getPhoneNumber(), ""));
        List<String> roles = new ArrayList<>();
        if (tenants.existsById(u.getId())) roles.add("TENANT");
        if (queries.existsLandlordsForUser(u.getId())) roles.add("LANDLORD");
        if (admins.existsById(u.getId())) roles.add("ADMIN");
        roles.sort(Comparator.comparingInt(x -> x.equals(u.getRole()) ? 0 : 1));
        out.put("roles", roles);
        out.put("status", u.getStatus());
        out.put("profile", profiles.findByUserId(u.getId()).map(this::profileMap).orElse(Map.of()));
        out.put(
                "settings",
                Map.of(
                        "inAppEnabled",
                        u.isInAppEnabled(),
                        "emailEnabled",
                        u.isEmailEnabled(),
                        "pushEnabled",
                        u.isPushEnabled()));
        return out;
    }

    private Map<String, Object> profileData(User u, PersonalProfile p) {
        return Map.of(
                "userId",
                u.getId(),
                "fullName",
                u.getFullName(),
                "address",
                Objects.toString(p.getAddress(), ""),
                "gender",
                Objects.toString(p.getGender(), ""),
                "occupation",
                Objects.toString(p.getOccupation(), ""),
                "university",
                Objects.toString(p.getUniversity(), ""),
                "bio",
                Objects.toString(p.getBio(), ""),
                "avatarFileId",
                Objects.toString(p.getAvatarFileId(), ""));
    }

    private Map<String, Object> profileMap(PersonalProfile p) {
        return Map.of(
                "id",
                p.getId(),
                "address",
                Objects.toString(p.getAddress(), ""),
                "gender",
                Objects.toString(p.getGender(), ""),
                "occupation",
                Objects.toString(p.getOccupation(), ""),
                "university",
                Objects.toString(p.getUniversity(), ""),
                "bio",
                Objects.toString(p.getBio(), ""),
                "avatarFileId",
                Objects.toString(p.getAvatarFileId(), ""));
    }

    private Map<String, Object> verificationData(Object v) {
        return mapper.convertValue(v, new TypeReference<Map<String, Object>>() {});
    }

    private void decide(String d, String status) {
        if (!"PENDING".equals(status) || !("APPROVE".equals(d) || "REJECT".equals(d)))
            throw conflict("Quyết định không hợp lệ");
    }

    private <T> T read(JsonNode n, Class<T> c) {
        try {
            return n == null ? null : mapper.treeToValue(n, c);
        } catch (Exception e) {
            throw bad("JSON request không hợp lệ");
        }
    }

    private String hash(String s) {
        if (s == null) return "";
        try {
            return HexFormat.of()
                    .formatHex(
                            MessageDigest.getInstance("SHA-256")
                                    .digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private DomainException bad(String m) {
        return new DomainException(Failure.INVALID_INPUT, m);
    }

    private DomainException unauthorized(String m) {
        return new DomainException(Failure.UNAUTHENTICATED, m);
    }

    private DomainException forbidden(String m) {
        return new DomainException(Failure.FORBIDDEN, m);
    }

    private DomainException conflict(String m) {
        return new DomainException(Failure.CONFLICT, m);
    }

    private DomainException notFound(String m) {
        return new DomainException(Failure.NOT_FOUND, m);
    }
}
