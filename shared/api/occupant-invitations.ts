import { validEmail, validPhone } from "./input.ts";
import { isRecord } from "./types.ts";

export type Candidate = { id: string; fullName: string; maskedContact: string };
export type CandidateResult = {
    items: Candidate[];
    canInviteByEmail: boolean;
    hint: string;
};

export const emailInvitationTitle = "Đồng ý và gửi email mời đăng ký";
export const candidateSearchLabel = "Tên, email hoặc số điện thoại";
export const candidateSearchPlaceholder = "Nhập tên người đã kết nối";
export const searchHint = "Để tìm người chưa kết nối, nhập đầy đủ email hoặc SĐT.";
export const deliveryLabels: Record<string, string> = {
    QUEUED: "Đang chờ gửi",
    SENDING: "Đang gửi",
    SENT: "Chờ đăng ký",
    FAILED: "Gửi thư thất bại",
};

export function candidateResult(query: string, data: unknown): CandidateResult {
    if (!isRecord(data) || !Array.isArray(data.items) || typeof data.canInviteByEmail !== "boolean")
        throw new Error("Không đọc được kết quả tìm người thuê.");
    const items = data.items.map(row => {
        if (!isRecord(row) || !row.id || typeof row.fullName !== "string")
            throw new Error("Thông tin người thuê không hợp lệ.");
        return { id: String(row.id), fullName: row.fullName, maskedContact: String(row.maskedContact || "") };
    });
    const canInviteByEmail = validEmail(query) && !items.length && data.canInviteByEmail && !data.pending;
    const hint = items.length ? (validEmail(query) || validPhone(query) ? "Tài khoản phù hợp" : "Bạn đã kết nối")
        : data.pending ? "Đã có thư mời đang chờ đăng ký. Bạn có thể gửi lại hoặc rút thư bên dưới."
        : canInviteByEmail ? "Email chưa đăng ký. TrọDay sẽ gửi liên kết đăng ký có hiệu lực 48 giờ đến " + query + "."
        : validPhone(query) ? "Không tìm thấy người thuê phù hợp với SĐT này. Bạn có thể nhập email để mời đăng ký."
        : validEmail(query) ? "Hiện chưa thể mời người này."
        : query ? "Không tìm thấy kết nối phù hợp. " + searchHint : searchHint;
    return { items, canInviteByEmail, hint };
}

// A result belongs only to the input and contract that started this lookup.
export function lookupCandidates(query: string, request: (signal: AbortSignal) => Promise<unknown>,
    receive: (data: CandidateResult) => void, fail: (message: string) => void) {
    if (query.normalize("NFC").length === 1) {
        receive({ items: [], canInviteByEmail: false, hint: "Nhập ít nhất 2 ký tự để tìm theo tên người đã kết nối." });
        return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
        try {
            const data = await request(controller.signal);
            if (!controller.signal.aborted) receive(candidateResult(query, data));
        } catch (error) {
            if (!controller.signal.aborted)
                fail(error instanceof Error ? error.message : "Không thể tra cứu người thuê.");
        }
    }, query ? 350 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
}
