package com.troday.api.web;

import com.troday.api.dto.Actor;
import com.troday.api.dto.OperationContext;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.security.SessionAuthenticator;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.MethodParameter;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class OperationContextResolver implements HandlerMethodArgumentResolver {
    private final SessionAuthenticator authenticator;

    public OperationContextResolver(SessionAuthenticator authenticator) {
        this.authenticator = authenticator;
    }

    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType() == OperationContext.class;
    }

    public Object resolveArgument(
            MethodParameter parameter,
            ModelAndViewContainer container,
            NativeWebRequest request,
            WebDataBinderFactory binderFactory) {
        return resolve(request.getNativeRequest(HttpServletRequest.class));
    }

    public OperationContext resolve(HttpServletRequest request) {
        Object cached = request.getAttribute(OperationContext.class.getName());
        if (cached instanceof OperationContext context) return context;
        String authorization = request.getHeader("Authorization");
        Actor actor = Actor.anonymous();
        if (authorization != null) {
            if (!authorization.startsWith("Bearer "))
                throw new DomainException(Failure.UNAUTHENTICATED, "Access token không hợp lệ");
            actor = authenticator.authenticate(authorization.substring(7));
        }
        Map<String, String> criteria = new LinkedHashMap<>();
        request.getParameterMap()
                .forEach((name, values) -> criteria.put(name, values.length == 0 ? "" : values[0]));
        OperationContext context =
                new OperationContext(actor, criteria, request.getHeader("If-Match"));
        request.setAttribute(OperationContext.class.getName(), context);
        return context;
    }
}
