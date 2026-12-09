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
    ["NO_ACCOMMODATION", "Đang tìm chỗ ở"], ["EXTERNAL", "Có chỗ ở ngoài Trọday"],
];
export const genderChoices: Choice[] = [
    ["ANY", "Không giới hạn"], ["FEMALE", "Nữ"], ["MALE", "Nam"], ["NON_BINARY", "Giới tính thứ ba"],
];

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

export const blankHabit: HabitDraft = { self: "", preferred: "", importance: "3", mandatory: false };

export type RoommateArea = { code: string; provinceCode: string; label: string };

export function roommateAreas(input: unknown): RoommateArea[] {
    if (!Array.isArray(input)) return [];
    return input.filter((row): row is RoommateArea =>
        isRecord(row) && typeof row.code === "string" &&
        typeof row.provinceCode === "string" && typeof row.label === "string");
}

function areaSearchText(value: string) {
    return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, " ").trim()
        .replace(/\b(?:tp hcm|tphcm|hcm|sai gon)\b/g, "ho chi minh")
        .replace(/\b(?:thanh pho|tp|tinh|quan|huyen|phuong|xa|dac khu)\s+/g, "");
}

export function searchRoommateAreas(areas: RoommateArea[], query: string) {
    const search = areaSearchText(query);
    if (!search) return areas.filter(area => area.code === area.provinceCode).slice(0, 8);
    const terms = search.split(" ");
    return areas.flatMap(area => {
        const label = areaSearchText(area.label);
        const words = label.split(" ");
        if (!terms.every(term => words.some(word => word.startsWith(term)))) return [];
        const rank = label === search ? 0 : label.startsWith(search + " ") ? 1 : 2;
        return [{ area, rank }];
    }).sort((left, right) => left.rank - right.rank)
        .slice(0, 8).map(result => result.area);
}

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
    if (criterion.valueType === "NUMBER") {
        if (!Number.isFinite(Number(value))) throw invalid();
        return Number(value);
    }
    if (criterion.valueType === "RANGE") {
        const [low, high, ...rest] = value.split(",").map(part => part.trim());
        if (self && high === undefined && Number.isFinite(Number(low))) return Number(low);
        if (!low || !high || rest.length || !Number.isFinite(Number(low)) || !Number.isFinite(Number(high)) || Number(low) > Number(high))
            throw invalid();
        return [Number(low), Number(high)];
    }
    if (criterion.valueType === "TIME" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw invalid();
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
