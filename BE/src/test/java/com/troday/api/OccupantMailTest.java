package com.troday.api;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.exception.DomainException;
import com.troday.api.integration.verification.VerificationDelivery;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class OccupantMailTest {
    private final JavaMailSender smtp = mock(JavaMailSender.class);
    private final VerificationDelivery delivery = new VerificationDelivery(new ObjectMapper(),
            new StaticListableBeanFactory(Map.of("smtp", smtp)).getBeanProvider(JavaMailSender.class));

    @Test
    void requiresMailRouteAndTrustedWebBase() {
        ReflectionTestUtils.setField(delivery, "inbox", "");
        ReflectionTestUtils.setField(delivery, "deliveryUrl", "");
        ReflectionTestUtils.setField(delivery, "smtpHost", "");
        assertThatThrownBy(delivery::requireInvitationDelivery).isInstanceOf(DomainException.class);
        ReflectionTestUtils.setField(delivery, "smtpHost", "smtp.example.test");
        ReflectionTestUtils.setField(delivery, "smtpFrom", "hello@example.test");
        ReflectionTestUtils.setField(delivery, "webUrl", "http://app.example.test");
        assertThatThrownBy(delivery::requireInvitationDelivery).isInstanceOf(DomainException.class);
        verifyNoInteractions(smtp);
    }

    @Test
    void smtpUsesSingleRecipientAndRegistrationLink() {
        ReflectionTestUtils.setField(delivery, "smtpHost", "smtp.example.test");
        ReflectionTestUtils.setField(delivery, "smtpFrom", "hello@example.test");
        ReflectionTestUtils.setField(delivery, "webUrl", "https://app.example.test/");
        Instant deadline = Instant.parse("2026-12-28T09:00:00Z");
        delivery.invite("tenant@example.test", "example", deadline, "key");
        var mail = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(smtp).send(mail.capture());
        assertThat(mail.getValue().getTo()).containsExactly("tenant@example.test");
        assertThat(mail.getValue().getText()).contains("https://app.example.test/?view=register#invite=example",
                "16:00 ngày 28/12/2026");
        doThrow(new MailSendException("offline")).when(smtp).send(any(SimpleMailMessage.class));
        assertThatThrownBy(() -> delivery.invite("tenant@example.test", "next", deadline, "key2"))
                .isInstanceOf(DomainException.class).hasMessageNotContaining("offline");
    }
}
