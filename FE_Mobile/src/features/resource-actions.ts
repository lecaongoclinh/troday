import type { RecordValue } from "../api/types.ts";

export function relatedActionIds(
    kind: string | undefined,
    item: RecordValue,
    userId?: string,
    role?: string,
    now = Date.now(),
): number[] {
    const status = String(item.status ?? "");
    const owner =
        role === "landlord" && (!item.landlordId || item.landlordId === userId);
    if (kind === "join") {
        const party =
            !!userId &&
            (item.applicantId === userId || item.requestedById === userId);
        if (["PENDING_CONSENT", "PENDING_LANDLORD"].includes(status)) {
            const needsConsent =
                (item.applicantId === userId && !item.applicantConsented) ||
                (item.requestedById === userId &&
                    !item.representativeConsented);
            return [
                ...(party && needsConsent ? [119] : []),
                ...(party ? [120] : []),
                ...(owner && status === "PENDING_LANDLORD" ? [121, 122] : []),
            ];
        }
        if (owner && status === "APPROVED") {
            const expires =
                typeof item.holdExpiresAt === "string"
                    ? Date.parse(item.holdExpiresAt)
                    : NaN;
            return [
                123,
                ...(Number.isFinite(expires) && expires > now ? [124] : []),
            ];
        }
        return [];
    }
    if (kind === "revision")
        return owner && status === "DRAFT" ? [107, 108] : [];
    if (kind === "member" || kind === "resident")
        return !owner
            ? []
            : [
                  ...(!item.tenantId && ["PLANNED", "ACTIVE"].includes(status)
                      ? [27]
                      : []),
                  ...(status === "PLANNED" ? [112] : []),
                  ...(status === "ACTIVE" &&
                  !item.representative &&
                  !item.isRepresentative
                      ? [125]
                      : []),
              ];
    if (kind === "house-service") return owner ? [142] : [];
    if (kind === "room-service") return owner ? [143] : [];
    return [];
}

export interface ListAction {
    id: number;
    title: string;
    params: Record<string, string>;
    initial?: RecordValue;
}
export function resourceActionTitle(id: number): string {
    return (
        (
            {
                27: "Mời liên kết tài khoản",
                107: "Sửa bản nháp",
                108: "Gửi phiên bản",
                112: "Hủy thành viên dự kiến",
                119: "Đồng ý vào ở",
                120: "Rút yêu cầu",
                121: "Duyệt giữ chỗ",
                122: "Từ chối yêu cầu",
                123: "Hủy giữ chỗ",
                124: "Xác nhận đã vào ở",
                125: "Ghi nhận rời phòng",
                142: "Cập nhật dịch vụ",
                143: "Cấu hình giá phòng",
            } as Record<number, string>
        )[id] ?? "Xem thao tác"
    );
}
export function listActions(
    feature: string,
    read: number,
    item: RecordValue,
    userId?: string,
    role?: string,
): ListAction[] {
    if (typeof item.id !== "string") return [];
    const id = item.id,
        status = String(item.status ?? "");
    if (read === 117)
        return relatedActionIds("join", item, userId, role).map((action) => ({
            id: action,
            title: resourceActionTitle(action),
            params: { requestId: id },
        }));
    if (read === 91 && status === "PENDING")
        return role === "landlord"
            ? [
                  {
                      id: 93,
                      title: "Phản hồi đề nghị",
                      params: { proposalId: id },
                  },
              ]
            : item.tenantId === userId
              ? [{ id: 94, title: "Rút đề nghị", params: { proposalId: id } }]
              : [];
    if (feature === "moderation")
        return status === "PENDING_REVIEW"
            ? [{ id: 54, title: "Duyệt hoặc từ chối", params: { postId: id } }]
            : status === "APPROVED"
              ? [{ id: 55, title: "Ẩn tin đăng", params: { postId: id } }]
              : status === "HIDDEN"
                ? [{ id: 56, title: "Khôi phục tin", params: { postId: id } }]
                : [];
    if (feature === "listings")
        return [
            ...(status !== "DELETED"
                ? [
                      {
                          id: 52,
                          title: "Chỉnh sửa tin",
                          params: { postId: id },
                          initial: item,
                      },
                  ]
                : []),
            ...(status === "APPROVED"
                ? [{ id: 55, title: "Ẩn tin", params: { postId: id } }]
                : []),
            ...(status === "HIDDEN"
                ? [{ id: 56, title: "Đăng lại tin", params: { postId: id } }]
                : []),
        ];
    if (feature === "connections" || read === 71)
        return [
            ...(status === "PENDING" && item.receiverId === userId
                ? [
                      {
                          id: 73,
                          title: "Phản hồi lời mời",
                          params: { requestId: id },
                      },
                  ]
                : []),
            ...(status === "PENDING" && item.senderId === userId
                ? [{ id: 74, title: "Rút lời mời", params: { requestId: id } }]
                : []),
            ...(status === "ACCEPTED" && !item.endedAt
                ? [
                      {
                          id: 84,
                          title: "Mở trò chuyện",
                          params: { requestId: id },
                      },
                      {
                          id: 75,
                          title: "Kết thúc kết nối",
                          params: { requestId: id },
                      },
                  ]
                : []),
        ];
    if (feature === "notifications")
        return [
            {
                id: 88,
                title: item.isRead ? "Đánh dấu chưa đọc" : "Đánh dấu đã đọc",
                params: { notificationId: id },
                initial: { isRead: !item.isRead },
            },
        ];
    return [];
}
