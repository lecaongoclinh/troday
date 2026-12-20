package com.troday.api.dto;

import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;

/** Verified identity, with no credentials or servlet state. */
public record Actor(Long userId, Long sessionId, boolean admin) {
    public static Actor anonymous() {
        return new Actor(null, null, false);
    }

    public long requireUserId() {
        if (userId == null)
            throw new DomainException(Failure.UNAUTHENTICATED, "Thiếu access token");
        return userId;
    }

    public long requireAdminId() {
        long id = requireUserId();
        if (!admin) throw new DomainException(Failure.FORBIDDEN, "Chỉ admin mới được phép");
        return id;
    }
}
