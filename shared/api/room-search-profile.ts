import { isRecord } from "./types.ts";
import { readAreaFields, type AreaFields } from "./areas.ts";

export const roomSearchProfilePath = "/me/room-search-profile";

export const roomSearchFields = [
    { name: "title", label: "Loại phòng mong muốn", placeholder: "Ví dụ phòng studio", maxLength: 120, kind: "text" },
    { name: "address", label: "Địa điểm muốn ở gần", placeholder: "Ví dụ gần ga Metro", maxLength: 150, kind: "text" },
    { name: "minArea", label: "Diện tích tối thiểu (m²)", placeholder: "20", maxLength: 11, kind: "decimal" },
    { name: "maxArea", label: "Diện tích tối đa (m²)", placeholder: "35", maxLength: 11, kind: "decimal" },
    { name: "minRent", label: "Giá thuê tối thiểu (đ/tháng)", placeholder: "2500000", maxLength: 16, kind: "decimal" },
    { name: "maxRent", label: "Giá thuê tối đa (đ/tháng)", placeholder: "3500000", maxLength: 16, kind: "decimal" },
    { name: "minCapacity", label: "Số người ở", placeholder: "2", maxLength: 10, kind: "integer" },
    { name: "amenities", label: "Tiện ích bắt buộc", placeholder: "Ví dụ Wifi, Máy giặt", maxLength: 1018, kind: "list" },
    { name: "description", label: "Mô tả nhu cầu", placeholder: "Ví dụ phòng yên tĩnh, có ánh sáng tự nhiên", maxLength: 600, kind: "textarea" },
] as const;

type ProfileField = (typeof roomSearchFields)[number]["name"];
export type RoomSearchDraft = Record<ProfileField, string> & AreaFields;

export function roomSearchDraft(profile: unknown): RoomSearchDraft {
    const source = isRecord(profile) ? profile : {};
    const fields = Object.fromEntries(roomSearchFields.map(({ name }) => {
        const value = source[name];
        return [name, name === "amenities" && Array.isArray(value) ? value.join(", ") : String(value ?? "")];
    })) as Record<ProfileField, string>;
    return { ...fields, ...readAreaFields(source) };
}

export function roomSearchProfileBody(draft: RoomSearchDraft) {
    const values = roomSearchDraft(draft);
    for (const field of roomSearchFields) {
        const value = values[field.name].trim();
        values[field.name] = field.kind === "decimal" ? value.replace(",", ".") : value;
        if (value.length > field.maxLength) throw new Error(`${field.label} dài tối đa ${field.maxLength} ký tự.`);
    }
    for (const [min, max, digits, label] of [
        ["minArea", "maxArea", 8, "Diện tích"], ["minRent", "maxRent", 13, "Giá thuê"],
    ] as const) {
        const pattern = new RegExp(`^\\d{1,${digits}}(\\.\\d{1,2})?$`);
        if ([values[min], values[max]].some(value => value && !pattern.test(value)))
            throw new Error(`${label} phải là số không âm, có tối đa 2 chữ số thập phân.`);
        if (values[min] && values[max] && Number(values[min]) > Number(values[max]))
            throw new Error(`${label} tối đa phải lớn hơn hoặc bằng mức tối thiểu.`);
    }
    if (values.minCapacity && (!/^\d+$/.test(values.minCapacity) || Number(values.minCapacity) < 1 || Number(values.minCapacity) > 2147483647))
        throw new Error("Số người ở phải là số nguyên dương hợp lệ.");
    if (values.provinceCode && !/^[A-Za-z0-9_-]+$/.test(values.provinceCode))
        throw new Error("Mã tỉnh/thành không hợp lệ.");
    if (values.areaLabel.length > 120) throw new Error("Khu vực mong muốn dài tối đa 120 ký tự.");
    if (values.localityCode && (!values.provinceCode || !/^\d{5}$/.test(values.localityCode)))
        throw new Error("Vui lòng chọn lại phường hoặc xã từ danh sách.");
    const amenities = [...new Set(values.amenities.split(",").map(value => value.trim()).filter(Boolean))];
    if (amenities.length > 10 || amenities.some(value => value.length > 100))
        throw new Error("Nhập tối đa 10 tiện ích, mỗi tiện ích dài tối đa 100 ký tự.");
    if (!values.areaLabel && !values.provinceCode && !roomSearchFields.some(({ name }) => name === "amenities" ? amenities.length > 0 : values[name]))
        throw new Error("Nhập ít nhất một nhu cầu tìm trọ.");
    return { ...values, amenities };
}
