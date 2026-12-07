import { isRecord } from "./types.ts";

export const savedRoomSearchPath = "/me/room-saved-search";

const searchKeys = ["q", "provinceCode", "maxRent", "minArea", "amenities", "radiusKm", "lat", "lng"] as const;
type SearchKey = (typeof searchKeys)[number];
export type RoomSearchParams = Partial<Record<SearchKey, string>>;

export function roomSearchParams(value: unknown): RoomSearchParams {
    if (!isRecord(value)) return {};
    const params: RoomSearchParams = {};
    for (const key of searchKeys) {
        const input = value[key];
        const normalized = typeof input === "string" || typeof input === "number" ? String(input).trim() : "";
        if (normalized) params[key] = normalized;
    }
    if (!params.radiusKm) {
        delete params.lat;
        delete params.lng;
    }
    return params;
}

export function validateQuickRoomSearch(params: RoomSearchParams) {
    for (const [key, digits, label] of [["maxRent", 13, "Giá thuê"], ["minArea", 8, "Diện tích"]] as const) {
        const value = params[key]?.replace(",", ".");
        if (value && !new RegExp(`^\\d{1,${digits}}(\\.\\d{1,2})?$`).test(value))
            throw new Error(`${label} phải là số không âm, có tối đa 2 chữ số thập phân.`);
        if (value) params[key] = value;
    }
    return params;
}
