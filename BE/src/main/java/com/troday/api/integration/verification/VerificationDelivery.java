package com.troday.api.integration.verification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Development inbox is opt-in. Production must configure an actual delivery adapter. */
@Component
public class VerificationDelivery {
    @Value("${troday.verification.local-inbox:}")
    private String inbox;

    @Value("${troday.verification.delivery-url:}")
    private String deliveryUrl;

    @Value("${troday.verification.delivery-token:}")
    private String deliveryToken;

    @Value("${troday.verification.invitation-web-url:}")
    private String webUrl;

    @Value("${spring.mail.host:}")
    private String smtpHost;

    @Value("${SMTP_FROM:}")
    private String smtpFrom;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    private String senderAddress() {
        return smtpFrom.isBlank() ? smtpUsername : smtpFrom;
    }

    private final ObjectMapper mapper;
    private final ObjectProvider<JavaMailSender> smtp;

    public VerificationDelivery(ObjectMapper mapper, ObjectProvider<JavaMailSender> smtp) {
        this.mapper = mapper;
        this.smtp = smtp;
    }

    public void deliver(Long user, String target, String purpose, String code) {
        send(Map.of("userId", user, "target", target, "purpose", purpose, "code", code),
                "userId=" + user + "\ntarget=" + target + "\npurpose=" + purpose + "\ncode=" + code,
                null);
    }

    public void requireInvitationDelivery() {
        if (smtpHost.isBlank() && deliveryUrl.isBlank() && inbox.isBlank())
            throw new DomainException(Failure.UNAVAILABLE, "Chưa cấu hình dịch vụ gửi email mời đăng ký.");
        if (!smtpHost.isBlank() && (senderAddress().isBlank() || smtp.getIfAvailable() == null))
            throw new DomainException(Failure.UNAVAILABLE, "Chưa cấu hình email người gửi.");
        try {
            URI uri = URI.create(webUrl);
            if (uri.getHost() != null && uri.getUserInfo() == null && uri.getQuery() == null
                    && uri.getFragment() == null && ("https".equals(uri.getScheme())
                    || ("http".equals(uri.getScheme()) && Set.of("localhost", "127.0.0.1").contains(uri.getHost()))))
                return;
        } catch (IllegalArgumentException ignored) {
        }
        throw new DomainException(Failure.UNAVAILABLE, "Chưa cấu hình địa chỉ web nhận lời mời hợp lệ.");
    }

    public void invite(String target, String token, Instant expires, String key) {
        requireInvitationDelivery();
        String url = webUrl.replaceFirst("/+$", "") + "/?view=register#invite=" + token;
        String purpose = "OCCUPANT_REGISTRATION_INVITE";
        if (!smtpHost.isBlank()) {
            String deadline = DateTimeFormatter.ofPattern("HH:mm 'ngày' dd/MM/yyyy")
                    .withZone(ZoneId.of("Asia/Ho_Chi_Minh")).format(expires);
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderAddress());
            message.setTo(target);
            message.setSubject("Bạn nhận được lời mời ở ghép tại TrọDay");
            message.setText("""
                    Xin chào bạn,

                    Đại diện một phòng trọ đã mời bạn ở ghép trên TrọDay.
                    Dùng email nhận thư này để đăng ký hoặc đăng nhập và xem lời mời.

                    %s

                    Liên kết chỉ dùng một lần, có hiệu lực đến %s (giờ Việt Nam).
                    Bạn có thể đồng ý hoặc từ chối trong mục Hợp đồng.
                    Nếu không mong đợi lời mời này, bạn có thể bỏ qua thư.
                    """.formatted(url, deadline));
            try {
                smtp.getObject().send(message);
            } catch (MailException e) {
                throw new DomainException(Failure.UNAVAILABLE, "Không gửi được email mời đăng ký.");
            }
            return;
        }
        send(Map.of("target", target, "purpose", purpose, "inviteUrl", url, "expiresAt", expires.toString()),
                "target=" + target + "\npurpose=" + purpose + "\ninviteUrl=" + url + "\nexpiresAt=" + expires,
                key);
    }

    private void send(Map<String, ?> payload, String localText, String key) {
        if (!deliveryUrl.isBlank()) {
            try {
                var uri = URI.create(deliveryUrl);
                if (!"https".equals(uri.getScheme())
                        && !("http".equals(uri.getScheme())
                                && Set.of("localhost", "127.0.0.1").contains(uri.getHost())))
                    throw new IllegalArgumentException();
                var builder =
                        HttpRequest.newBuilder(uri)
                                .timeout(Duration.ofSeconds(10))
                                .header("Content-Type", "application/json");
                if (!deliveryToken.isBlank())
                    builder.header("Authorization", "Bearer " + deliveryToken);
                if (key != null) builder.header("Idempotency-Key", key);
                var request =
                        builder.POST(BodyPublishers.ofString(mapper.writeValueAsString(payload)))
                                .build();
                var response =
                        HttpClient.newBuilder()
                                .connectTimeout(Duration.ofSeconds(5))
                                .build()
                                .send(request, BodyHandlers.discarding());
                if (response.statusCode() < 200 || response.statusCode() > 299)
                    throw new IOException();
                return;
            } catch (Exception e) {
                if (e instanceof InterruptedException) Thread.currentThread().interrupt();
                throw new DomainException(Failure.UNAVAILABLE, "Không gửi được mã xác minh");
            }
        }
        if (inbox.isBlank())
            throw new DomainException(Failure.UNAVAILABLE, "Chưa cấu hình dịch vụ gửi mã xác minh");
        try {
            Path folder = Path.of(inbox).toAbsolutePath().normalize();
            Files.createDirectories(folder);
            Files.writeString(
                    folder.resolve(UUID.randomUUID() + ".txt"),
                    localText,
                    StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE_NEW);
        } catch (IOException e) {
            throw new DomainException(Failure.UNAVAILABLE, "Không gửi được mã xác minh");
        }
    }
}
