import type { Endpoint, RecordValue } from "../api/types.ts";

// Keep an explicit review for changes with financial, contractual or moderation impact.
const reviewIds = new Set([
    8, 11, 14, 17, 21, 26, 36, 39, 40, 45, 54, 55, 56, 73, 74, 75, 93, 94, 98,
    99, 100, 103, 108, 109, 110, 111, 112, 113, 119, 120, 121, 122, 123, 124,
    125, 128, 130, 132, 133, 134, 135, 149, 150, 151, 152, 155, 160, 163, 164,
    174,
]);
export function needsConfirmation(e: Endpoint): boolean {
    if (e.method === "GET") return false;
    if (e.id === "API-061") return false;
    return e.method === "DELETE" || reviewIds.has(Number(e.id.slice(4)));
}
const titles: Record<number, string> = {
    1: "Đăng ký tài khoản",
    2: "Đăng nhập",
    4: "Thông tin cá nhân",
    5: "Cài đặt thông báo",
    22: "Xác minh số điện thoại",
    23: "Nhập mã xác minh",
    24: "Quên mật khẩu",
    25: "Nhập mã khôi phục",
    26: "Đặt mật khẩu mới",
    30: "Thêm nhà trọ",
    32: "Sửa thông tin nhà",
    43: "Thêm phòng",
    44: "Sửa thông tin phòng",
    51: "Đăng tin cho thuê",
    52: "Chỉnh sửa tin đăng",
    60: "Lưu tin",
    61: "Bỏ lưu tin",
    63: "Hồ sơ ở ghép",
    67: "Tiêu chí sinh hoạt",
    72: "Gửi lời mời ở ghép",
    76: "Nhắn tin chủ trọ",
    84: "Mở cuộc trò chuyện",
    88: "Đánh dấu đã đọc",
    89: "Đọc tất cả thông báo",
    92: "Đề nghị xem phòng",
    97: "Hẹn lịch xem phòng",
    103: "Lập hợp đồng từ lịch đã xem",
    118: "Mời người ở ghép vào phòng",
    109: "Xác nhận hợp đồng",
    147: "Lập hóa đơn",
    150: "Ghi nhận thanh toán",
    154: "Đánh giá phòng",
    156: "Gửi phản ánh",
};
export function actionTitle(e: Endpoint): string {
    return titles[Number(e.id.slice(4))] ?? e.title;
}
export function submitTitle(e: Endpoint): string {
    if (needsConfirmation(e)) return "Xem lại và xác nhận";
    if (e.method === "GET") return "Xem thông tin";
    const id = Number(e.id.slice(4));
    if (id === 1) return "Tạo tài khoản";
    if (id === 2) return "Đăng nhập";
    if (id === 24) return "Gửi mã khôi phục";
    if (id === 25) return "Xác minh mã";
    if (id === 22) return "Gửi mã xác minh";
    if (e.method === "PATCH" || [5, 63, 67, 143].includes(id))
        return "Lưu thay đổi";
    return actionTitle(e);
}

export function profileFormValues(user: RecordValue): RecordValue {
    const profile = user.profile;
    return {
        ...(profile && typeof profile === "object" && !Array.isArray(profile)
            ? profile
            : {}),
        ...user,
    };
}

export function isDisplayField(key: string, value: unknown): boolean {
    if (value === null || value === undefined || value === "") return false;
    if (
        /(password|token|secret|storageKey|sha256|uploadUrl|downloadUrl|resetGrant)/i.test(
            key,
        )
    )
        return false;
    if (key === "id" || /Ids?$/.test(key)) return false;
    return ![
        "allowedActions",
        "rowVersion",
        "contentVersion",
        "profileVersion",
        "proposalHash",
        "membersSnapshot",
        "serviceTermsSnapshot",
        "requirementsSnapshot",
        "houseSnapshot",
        "payerSnapshot",
        "beforeSnapshot",
        "afterSnapshot",
        "images",
        "photoUrl",
        "createdAt",
        "updatedAt",
    ].includes(key);
}

export interface ReferenceOption {
    id: string;
    title: string;
    subtitle?: string;
}
export function referenceOption(
    row: RecordValue,
    fieldName: string,
    fromPosts = false,
): ReferenceOption | undefined {
    const item =
        row.profile &&
        typeof row.profile === "object" &&
        !Array.isArray(row.profile)
            ? (row.profile as RecordValue)
            : row;
    const id =
        fromPosts && ["roomId", "targetRoomId"].includes(fieldName)
            ? row.roomId
            : ["receiverId", "applicantId", "tenantId"].includes(fieldName)
              ? (item.tenantId ?? item.id)
              : item.id;
    if (typeof id !== "string") return undefined;
    const title =
        item.fullName ??
        item.name ??
        item.title ??
        item.contractNumber ??
        item.code ??
        item.originalName ??
        (item.revisionNumber != null
            ? `Phiên bản ${item.revisionNumber}`
            : undefined) ??
        (item.preferredLocation
            ? `Hồ sơ tại ${item.preferredLocation}`
            : undefined) ??
        `Lựa chọn ${id}`;
    const house =
        item.house && typeof item.house === "object"
            ? (item.house as RecordValue)
            : {};
    return {
        id,
        title: String(title),
        subtitle:
            String(
                item.address ?? house.address ?? item.preferredLocation ?? "",
            ) || undefined,
    };
}
