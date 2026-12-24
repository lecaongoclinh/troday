import { isRecord } from "./types.ts";

export type Choice = readonly [string, string];
type HabitValue = string | number | boolean | [number, number] | null;

export type LifestyleCriterion = {
    id: string;
    code: string;
    name: string;
    valueType: string;
    choices?: Choice[];
};

export type HabitDraft = {
    self: string;
    preferred: string;
    importance: string;
    mandatory: boolean;
};

export type RoommateDraft = {
    housingStatus: string;
    preferredLocation: string;
    preferredAreaCode: string;
    availableFrom: string;
    preferredGender: string;
    budgetMin: string;
    budgetMax: string;
    externalContext: string;
    active: boolean;
    profileVersion?: string;
    habits: Record<string, HabitDraft>;
};

export const housingChoices: Choice[] = [
    ["NO_ACCOMMODATION", "Đang tìm chỗ ở"], ["EXTERNAL", "Có chỗ ở ngoài trọDay"],
];
export const activeHousingLabel = "Đang ở trong hệ thống";

// The lease may have expired while the tenant is still living in the room.
// An unavailable membership list is different from a verified absence of stays.
export function roommateHousingStatus(contracts: unknown, tenantId: string | undefined, selected: unknown) {
    if (!tenantId || !Array.isArray(contracts)) return undefined;
    let complete = true;
    for (const contract of contracts) {
        if (!isRecord(contract) || !Array.isArray(contract.members)) {
            complete = false;
            continue;
        }
        if (contract.members.some(member => isRecord(member) && member.status === "ACTIVE"
            && member.tenantId != null && String(member.tenantId) === String(tenantId))) {
            return "IN_SYSTEM";
        }
    }
    if (!complete) return undefined;
    return selected === "EXTERNAL" ? "EXTERNAL" : "NO_ACCOMMODATION";
}

export const personalGenderChoices: Choice[] = [
    ["FEMALE", "Nữ"], ["MALE", "Nam"], ["NON_BINARY", "Giới tính thứ ba"],
];
export const genderChoices: Choice[] = [["ANY", "Không giới hạn"], ...personalGenderChoices];
export const roommateFilterGuide = "Ít nhất một người phải đang tìm chỗ ở. Giới tính trong hồ sơ cá nhân của mỗi người phải phù hợp với mong muốn của người kia. Chọn “Không giới hạn” nếu bạn không có yêu cầu về giới tính.";

function scoreChoices(labels: string[]): Choice[] {
    return labels.map((label, index) => [String(index + 1), label]);
}

const lifestyleScales = new Map([
    ["CLEANLINESS", {
        name: "Mức độ gọn gàng",
        choices: scoreChoices(["Thường bừa bộn", "Hơi bừa bộn", "Gọn gàng vừa phải", "Khá gọn gàng", "Rất gọn gàng"]),
    }],
    ["NOISE_LEVEL", {
        name: "Mức độ tiếng ồn",
        choices: scoreChoices(["Rất yên tĩnh", "Khá yên tĩnh", "Âm thanh vừa phải", "Khá náo nhiệt", "Rất náo nhiệt"]),
    }],
]);

export const importanceChoices: Choice[] = [
    ["0", "Không tính điểm"],
    ...scoreChoices(["Hầu như không quan trọng", "Ít quan trọng", "Quan trọng vừa phải", "Khá quan trọng", "Rất quan trọng"]),
];

export function lifestyleName(code: unknown, name: unknown) {
    return lifestyleScales.get(String(code))?.name ?? String(name ?? "");
}

export const habitGuide = "Mức 1–5 là trọng số khi tính điểm sinh hoạt. Mức 0 bỏ qua mong muốn khi tính điểm. Nếu bật Bắt buộc, cả hai phải đáp ứng yêu cầu của nhau, kể cả ở mức 0. Thiếu thông tin hoặc khác mức đã chọn đều không đạt.";
export const sleepGuide = "Nhập giờ ngủ theo định dạng 24 giờ, ví dụ 23:30. Hai giờ ngủ được so sánh qua nửa đêm. Nếu bật Bắt buộc, giờ ngủ phải trùng chính xác.";

export function sleepTimeInput(input: string) {
    const digits = input.replace(/[^0-9]/g, "").slice(0, 4);
    return digits.length <= 2 ? digits : digits.slice(0, 2) + ":" + digits.slice(2);
}

export const blankHabit: HabitDraft = { self: "", preferred: "", importance: "3", mandatory: false };

export { readAreas as roommateAreas, searchAreas as searchRoommateAreas } from "./areas.ts";

function decoded(value: unknown): unknown {
    if (typeof value !== "string") return value;
    try { return JSON.parse(value); } catch { return value; }
}

export function criterionOptions(input: unknown): LifestyleCriterion[] {
    if (!Array.isArray(input)) return [];
    return input.filter(isRecord).map(row => {
        const code = String(row.code);
        const valueType = String(row.valueType);
        const allowed = decoded(row.allowedValues);
        let choices: Choice[] | undefined;
        if (valueType === "BOOLEAN") choices = [["true", "Có"], ["false", "Không"]];
        if (valueType === "CATEGORY" && Array.isArray(allowed)) {
            choices = allowed.filter(value => typeof value === "string").map(value => [value, value]);
        }
        if (valueType === "NUMBER") {
            choices = lifestyleScales.get(code)?.choices;
        }
        return { id: String(row.id), code, name: lifestyleName(code, row.name), valueType, choices };
    });
}

export function roommateDraft(input: unknown, values: unknown): RoommateDraft {
    const profile = isRecord(input) ? input : {};
    const local = new Date();
    local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
    const habits: Record<string, HabitDraft> = {};
    if (Array.isArray(values)) for (const row of values.filter(isRecord)) {
        habits[String(row.criterionId)] = {
            self: String(decoded(row.selfValue) ?? ""),
            preferred: String(decoded(row.preferredValue) ?? ""),
            importance: String(row.importance ?? 3),
            mandatory: row.isMandatory === true,
        };
    }
    return {
        housingStatus: String(profile.housingStatus ?? "NO_ACCOMMODATION"),
        preferredLocation: String(profile.preferredLocation ?? ""),
        preferredAreaCode: String(profile.preferredAreaCode ?? ""),
        availableFrom: String(profile.availableFrom ?? local.toISOString().slice(0, 10)),
        preferredGender: String(profile.preferredGender || "ANY"),
        budgetMin: String(profile.budgetMin ?? ""),
        budgetMax: String(profile.budgetMax ?? ""),
        externalContext: String(profile.externalContext ?? ""),
        active: profile.active !== false,
        profileVersion: profile.profileVersion == null ? undefined : String(profile.profileVersion),
        habits,
    };
}

function lifestyleValue(criterion: LifestyleCriterion, input: string, self: boolean): HabitValue {
    const value = input.trim();
    if (!value) return null;
    const invalid = () => new Error(`Kiểm tra giá trị của tiêu chí ${criterion.name}.`);
    if (criterion.choices && !criterion.choices.some(([key]) => key === value)) throw invalid();
    if (criterion.valueType === "BOOLEAN") return value === "true";
    const numeric = (text: string) => /^-?\d+(?:\.\d+)?$/.test(text) && Number.isFinite(Number(text));
    if (criterion.valueType === "NUMBER") {
        if (!numeric(value)) throw invalid();
        return Number(value);
    }
    if (criterion.valueType === "RANGE") {
        const [low, high, ...rest] = value.split(",").map(part => part.trim());
        if (self && high === undefined && numeric(low)) return Number(low);
        if (!low || !high || rest.length || !numeric(low) || !numeric(high) || Number(low) > Number(high))
            throw invalid();
        return [Number(low), Number(high)];
    }
    if (criterion.valueType === "TIME" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
        throw new Error(`Nhập ${criterion.name.toLowerCase()} từ 00:00 đến 23:59.`);
    return value;
}

export function roommateProfileBody(draft: RoommateDraft, criteria: LifestyleCriterion[]) {
    const date = draft.availableFrom.trim();
    const parsed = new Date(date);
    if (!draft.preferredAreaCode) throw new Error("Vui lòng chọn khu vực từ danh sách.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date)
        throw new Error("Nhập ngày có thể ở ghép theo định dạng YYYY-MM-DD.");
    const budget = (input: string) => {
        const value = input.trim();
        if (!value) return null;
        if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(value)) throw new Error("Nhập ngân sách bằng đồng, từ 0 trở lên.");
        return value;
    };
    const min = budget(draft.budgetMin), max = budget(draft.budgetMax);
    if (min !== null && max !== null && Number(min) > Number(max)) throw new Error("Ngân sách tối đa cần lớn hơn hoặc bằng tối thiểu.");
    const preferences = criteria.flatMap(criterion => {
        const row = draft.habits[criterion.id] ?? blankHabit;
        const selfValue = lifestyleValue(criterion, row.self, true);
        const preferredValue = lifestyleValue(criterion, row.preferred, false);
        if (row.mandatory && preferredValue === null) throw new Error(`Chọn mong muốn cho tiêu chí bắt buộc ${criterion.name}.`);
        if (selfValue === null && preferredValue === null) return [];
        const importance = Number(row.importance);
        if (!importanceChoices.some(([key]) => key === row.importance)) throw new Error("Chọn mức quan trọng hợp lệ.");
        return [{ criterionId: criterion.id, selfValue, preferredValue, isMandatory: row.mandatory, importance }];
    });
    return {
        housingStatus: draft.housingStatus,
        externalContext: draft.housingStatus === "EXTERNAL" ? draft.externalContext.trim() : null,
        preferredAreaCode: draft.preferredAreaCode,
        preferredGender: draft.preferredGender,
        availableFrom: date,
        budgetMin: min,
        budgetMax: max,
        active: draft.active,
        profileVersion: draft.profileVersion,
        criteria: preferences,
    };
}

export function lifestyleDisplay(value: unknown, code?: unknown) {
    if (typeof value === "boolean") return value ? "Có" : "Không";
    if (Array.isArray(value)) return value.join(" – ");
    const score = String(value ?? "");
    return lifestyleScales.get(String(code))?.choices.find(([key]) => key === score)?.[1] ?? score;
}

function cardCriteria(rows: unknown) {
    return Array.isArray(rows) ? rows.filter(isRecord)
        .filter(item => item.value != null && item.value !== "")
        .map(item => ({
            code: String(item.code),
            label: lifestyleName(item.code, item.label),
            value: lifestyleDisplay(item.value, item.code),
        })) : [];
}

// Both clients use the public profile in the match response. Ranking metadata stays outside the card.
export function roommateCardData(profile: Record<string, unknown>) {
    const name = String(profile.displayName || "Người thuê").trim();
    const initials = name.split(/\s+/).slice(-2).map(part => part[0]).join("").toUpperCase();
    const amount = (value: unknown) => value == null || value === "" || !Number.isFinite(Number(value))
        ? "" : Number(value).toLocaleString("vi-VN");
    const min = amount(profile.budgetMin), max = amount(profile.budgetMax);
    const budget = min && max ? (min === max ? min : min + " – " + max)
        : min ? "Từ " + min : max ? "Tối đa " + max : "";
    const housing = profile.housingStatus === "IN_SYSTEM" ? "Có phòng trên trọDay"
        : profile.housingStatus === "EXTERNAL" ? "Có chỗ ở ngoài trọDay" : "Đang tìm chỗ ở";
    const gender = genderChoices.find(([key]) => key === profile.preferredGender)?.[1];
    return {
        name, initials, housing,
        personalGender: personalGenderChoices.find(([key]) => key === profile.gender)?.[1] ?? "Chưa chia sẻ",
        habits: cardCriteria(profile.lifestyles),
        mandatoryCriteria: cardCriteria(profile.mandatoryCriteria),
        location: String(profile.preferredLocation || "Chưa chia sẻ khu vực"),
        budget: budget ? budget + " đ" : "Chưa chia sẻ",
        available: typeof profile.availableFrom === "string" && profile.availableFrom
            ? profile.availableFrom.split("-").reverse().join("/") : "Chưa xác định",
        gender: gender ?? "Chưa chia sẻ",
        genderRequired: gender !== undefined && profile.preferredGender !== "ANY",
    };
}

export const roommateFlip = {
    front: "Lật thẻ xem chi tiết",
    back: "Quay lại mặt trước",
    budget: "Ngân sách mỗi người / tháng",
    gender: "Giới tính bạn ghép mong muốn",
    habits: "Nếp sinh hoạt",
    empty: "Chưa chia sẻ thói quen sinh hoạt.",
};

export const swipeThreshold = 72;

export function swipeAxis(dx: number, dy: number): "horizontal" | "vertical" | undefined {
    const x = Math.abs(dx);
    const y = Math.abs(dy);
    if (x > 10 && x > y * 1.35) return "horizontal";
    if (y > 10 && y >= x) return "vertical";
}

export function swipeDecision(dx: number, dy: number): boolean | undefined {
    if (Math.abs(dx) >= swipeThreshold && swipeAxis(dx, dy) === "horizontal") return dx > 0;
}

export const roommateSwipeGuide = {
    title: "Cách chọn bạn ở ghép",
    flip: "Chạm vào thẻ để xem chi tiết hoặc lật lại.",
    left: "Vuốt trái để bỏ qua hồ sơ.",
    right: "Vuốt phải để gửi lời mời ở ghép.",
    buttons: "Bạn cũng có thể dùng hai nút dưới thẻ.",
    dismiss: "Đã hiểu",
};

export function roommateSwipeBody(suitable: boolean, feedbackRevision: string) {
    return { suitable, feedbackRevision, ...(suitable ? { sendInvitation: true } : {}) };
}

export function roommateSwipeMessage(result: unknown) {
    const status = isRecord(result) ? result.invitationStatus : null;
    if (status === "SENT") return "Đã gửi lời mời ở ghép.";
    if (status === "ALREADY_OPEN") return "Hai bạn đã có lời mời hoặc kết nối.";
    return "Đã lưu hồ sơ bạn quan tâm.";
}
