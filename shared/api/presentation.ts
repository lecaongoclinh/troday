import { displayValue } from "./labels.ts";
import type { RecordValue } from "./types.ts";

const systemLabels: Record<string, string> = {
    "Contract representative changed": "Đã thay đổi đại diện hợp đồng",
    "Contract confirmation requested": "Cần xác nhận hợp đồng",
    "House verification pending": "Hồ sơ quyền cho thuê đang chờ duyệt",
    "House verification updated": "Đã xử lý hồ sơ quyền cho thuê",
    "Last resident left the room": "Người ở cuối cùng đã rời phòng",
    "Contract terminated by confirmed request": "Hợp đồng đã kết thúc theo yêu cầu được xác nhận",
    "Transferred to another contract": "Đã chuyển sang hợp đồng khác",
};

export function localizeSystemText(text: string): string {
    return Object.hasOwn(systemLabels, text) ? systemLabels[text] : text;
}

export function localizeNotification(notification: RecordValue): RecordValue {
    const { title, content, type } = notification;
    let localized = content;
    if (typeof content === "string") {
        if (type === "HOUSE_VERIFICATION") {
            localized = content.replace(/^Review house #(\d+)$/, "Kiểm tra nhà #$1")
                .replace(/^(APPROVE|REJECT):\s*/, (_, status) => `${displayValue(status)}. `).trimEnd();
        } else if (type === "REPRESENTATIVE_CHANGED") {
            localized = content.replace(/^(.+?) is now the representative\./, "$1 hiện là đại diện hợp đồng.");
        } else if (type === "POST_MODERATION" || type === "VERIFICATION_DECISION") {
            localized = displayValue(content);
        }
    }
    return { ...notification, title: typeof title === "string" ? localizeSystemText(title) : title, content: localized };
}
