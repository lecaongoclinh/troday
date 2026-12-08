import type { RecordValue } from "../api/types.ts";
import { dateVN } from "../utils/format.ts";

export const inviteRoommateTitle = "Mời người ở ghép vào phòng";

export function canInviteRoommate(contract: RecordValue, userId?: string, role?: string) {
    return Boolean(userId && role === "tenant" && contract.representativeTenantId === userId
        && typeof contract.id === "string" && contract.status === "ACTIVE"
        && typeof contract.endDate === "string" && contract.endDate >= dateVN());
}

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
    lockedFields?: string[];
}

export function viewingListActions(item: RecordValue, userId?: string, role?: string, proposal = false): ListAction[] {
    if (typeof item.id !== "string" || !userId) return [];
    const owner = role === "landlord" && (proposal ? item.landlordId : item.createdById) === userId;
    const tenant = role === "tenant" && item.tenantId === userId;
    if (!owner && !tenant) return [];
    if (proposal) {
        if (item.status !== "PENDING") return [];
        const params = { proposalId: item.id };
        return owner ? [
            { id: 93, title: "Chấp nhận", params, initial: { decision: "ACCEPT" }, lockedFields: ["decision"] },
            { id: 93, title: "Từ chối", params, initial: { decision: "REJECT" }, lockedFields: ["decision"] },
        ] : [{ id: 94, title: "Rút đề nghị", params }];
    }
    const params = { viewingId: item.id };
    if (item.status === "SCHEDULED") return [{ id: 99, title: "Hủy lịch xem", params }];
    if (owner && item.status === "COMPLETED" && item.rentalDecision === "AGREED") {
        return [{ id: 103, title: "Lập hợp đồng", params, initial: params }];
    }
    return [];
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
    if (read === 101 && canInviteRoommate(item, userId, role))
        return [{ id: 118, title: inviteRoommateTitle, params: {}, initial: { contractId: id }, lockedFields: ["contractId"] }];
    if (read === 117)
        return relatedActionIds("join", item, userId, role).map((action) => ({
            id: action,
            title: resourceActionTitle(action),
            params: { requestId: id },
        }));
    if (feature === "moderation")
        return status === "PENDING_REVIEW"
            ? [
                  { id: 54, title: "Duyệt", params: { postId: id }, initial: { decision: "APPROVE" }, lockedFields: ["decision"] },
                  { id: 54, title: "Từ chối", params: { postId: id }, initial: { decision: "REJECT" }, lockedFields: ["decision"] },
              ]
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
        ];
    if (feature === "invoices" && role === "landlord") {
        const params = { invoiceId: id };
        if (status === "UNPAID" || status === "OVERDUE")
            return [{ id: 150, title: "Xác nhận thu", params }];
    }
    if (feature === "residents" && role === "landlord" && typeof item.contractId === "string") {
        const params = { contractId: item.contractId };
        return [
            ...(status === "PLANNED" ? [{ id: 110, title: "Xác nhận vào ở", params,
                initial: { memberIds: [id] } }] : []),
            ...relatedActionIds("resident", item, userId, role).map(action => ({
                id: action, title: resourceActionTitle(action), params: { ...params, memberId: id },
            })),
        ];
    }
    if (feature === "templates" && role === "admin") {
        return [
            { id: 166, title: "Sửa nội dung", params: {}, initial: { name: item.name, content: item.content }, lockedFields: ["name"] },
            { id: 167, title: item.active ? "Ngừng dùng" : "Bật", params: { templateId: id },
                initial: { active: !item.active }, lockedFields: ["active", "content"] },
        ];
    }
    if (feature === "reports" && role === "admin" && ["PENDING", "INVESTIGATING"].includes(status))
        return [{ id: 160, title: "Xử lý báo cáo", params: { reportId: id } }];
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
