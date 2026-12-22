import { displayFieldValue, label, labels, values } from "./labels.ts";
import { isRecord } from "./types.ts";
import { viewingTimeErrors } from "./viewing.ts";

export function snapshotText(
    value: unknown,
    fieldName = "",
    depth = 0,
): string {
    if (depth > 4) return "Xem thêm thông tin liên quan";
    if (typeof value === "string" && /^[\[{]/.test(value.trim())) {
        try {
            return snapshotText(JSON.parse(value), fieldName, depth + 1);
        } catch {
            return value;
        }
    }
    if (Array.isArray(value))
        return value
            .map((item) => snapshotText(item, fieldName, depth + 1))
            .join("; ");
    if (isRecord(value))
        return Object.entries(value)
            .filter(
                ([key]) =>
                    !/(password|token|secret|storageKey|sha256)/i.test(key),
            )
            .map(
                ([key, item]) =>
                    `${label(key)}: ${snapshotText(item, key, depth + 1)}`,
            )
            .join("; ");
    return displayFieldValue(fieldName, value);
}

const endpointTitles: Record<number, string> = {
    3: "Thông tin tài khoản",
    12: "Hồ sơ xác minh danh tính",
    13: "Chi tiết hồ sơ danh tính",
    14: "Duyệt hoặc từ chối hồ sơ danh tính",
    15: "Hồ sơ xác minh chủ trọ",
    16: "Chi tiết hồ sơ chủ trọ",
    17: "Duyệt hoặc từ chối hồ sơ chủ trọ",
    18: "Gia hạn phiên đăng nhập",
    22: "Gửi mã xác minh số điện thoại",
    23: "Xác nhận mã xác minh số điện thoại",
    25: "Xác nhận mã khôi phục mật khẩu",
    32: "Sửa thông tin nhà trọ",
    45: "Thay đổi sức chứa phòng",
    60: "Lưu tin đăng",
    76: "Nhắn tin về phòng",
    83: "Lịch xem trong cuộc trò chuyện",
    84: "Mở cuộc trò chuyện ở ghép",
    85: "Chia sẻ tin đăng cho bạn ở ghép",
    86: "Thông báo của bạn",
    90: "Cập nhật hoạt động trực tiếp",
    96: "Chi tiết lịch xem phòng",
    98: "Ghi nhận kết quả xem phòng",
    99: "Hủy lịch xem phòng",
    100: "Quyết định thuê",
    102: "Chi tiết hợp đồng",
    104: "Xem trước lịch xem sẽ đóng khi gửi hợp đồng",
    106: "Yêu cầu chỉnh sửa hợp đồng",
    107: "Chỉnh sửa bản nháp hợp đồng",
    108: "Gửi lại hợp đồng",
    110: "Xác nhận vào ở",
    111: "Hủy hợp đồng trước khi vào ở",
    112: "Hủy thành viên dự kiến",
    113: "Nhập hợp đồng giấy đã ký",
    119: "Xác nhận đồng ý vào ở",
    121: "Duyệt và giữ chỗ vào ở",
    123: "Hủy giữ chỗ vào ở",
    125: "Ghi nhận rời phòng",
    128: "Bàn giao đại diện và ghi nhận rời phòng",
    132: "Phản hồi đề nghị điều chỉnh hợp đồng",
    133: "Xác nhận phương án điều chỉnh",
    134: "Hủy yêu cầu điều chỉnh",
    135: "Áp dụng điều chỉnh hợp đồng",
    142: "Cập nhật dịch vụ nhà trọ",
    143: "Cập nhật dịch vụ phòng",
    146: "Chi tiết hóa đơn",
    149: "Phát hành hóa đơn",
    150: "Ghi nhận thanh toán",
    151: "Hủy hóa đơn",
    152: "Tạo hóa đơn thay thế",
    155: "Kiểm duyệt đánh giá",
    160: "Xử lý báo cáo",
    170: "Chuẩn bị tải tệp lên",
    171: "Hoàn tất tải tệp lên",
    172: "Thông tin tệp",
    173: "Mở tệp riêng tư",
    174: "Xóa tệp",
};

export function endpointTitle(id: string, fallback: string): string {
    return endpointTitles[Number(id.slice(4))] ?? fallback;
}

const systemText: Record<string, string> = {
    ...viewingTimeErrors,
    "Contract confirmation requested": "Yêu cầu xác nhận hợp đồng",
    "Contract representative changed": "Thay đổi đại diện hợp đồng",
    "House verification pending": "Hồ sơ quyền cho thuê chờ duyệt",
    "House verification updated": "Hồ sơ quyền cho thuê đã được cập nhật",
    "Initial contract representative": "Đại diện hợp đồng ban đầu",
    "Last resident left the room": "Người ở cuối cùng đã rời phòng",
    "Contract terminated by confirmed request":
        "Hợp đồng kết thúc theo đề nghị đã xác nhận",
    "Transferred to another contract": "Đã chuyển sang hợp đồng khác",
    "Evidence checked": "Đã đối chiếu minh chứng",
    "Applicant withdrew": "Người nộp đã rút hồ sơ",
};

export function localizeSystemText(value: string): string {
    return Object.hasOwn(systemText, value) ? systemText[value] : value;
}

// Only server-generated notifications use these legacy sentence patterns.
// Never run them over chat messages, room listings, or personal profile text.
export function localizeNotification<T extends Record<string, unknown>>(
    row: T,
): T {
    const result: Record<string, unknown> = { ...row };
    if (typeof row.title === "string")
        result.title = localizeSystemText(row.title);
    if (typeof row.content === "string") {
        let content = localizeSystemText(row.content);
        if (row.type === "REPRESENTATIVE_CHANGED")
            content = content.replace(
                /^(.+?) is now the representative\.\s*/,
                "$1 hiện là người đại diện. ",
            );
        if (row.type === "HOUSE_VERIFICATION") {
            content = content.replace(
                /^Review house #(\d+)$/,
                "Xét duyệt nhà trọ #$1",
            );
            content = content.replace(
                /^(APPROVE|REJECT|REVOKE):\s*/,
                (_, code: string) =>
                    `${code === "REVOKE" ? "Thu hồi" : displayFieldValue("decision", code)}: `,
            );
        }
        result.content = content;
    }
    return result as T;
}

// Backend validation may mention API field names or return an English SQL
// message. Render readable Vietnamese without exposing implementation details.
export function userFacingError(value: unknown, fallback: string): string {
    if (typeof value !== "string" || !value.trim()) return fallback;
    const text = localizeSystemText(value.trim());
    if (!/[À-ỹđĐ]/u.test(text)) return fallback;
    return text
        .replace(/\b[A-Za-z][A-Za-z0-9_]*\b/g, (word) => {
            if (Object.hasOwn(labels, word))
                return labels[word].toLocaleLowerCase("vi-VN");
            if (Object.hasOwn(values, word))
                return values[word].toLocaleLowerCase("vi-VN");
            return word;
        })
        .replace(/^\p{Ll}/u, (letter) => letter.toLocaleUpperCase("vi-VN"));
}
