import { isRecord } from "./types.ts";

export const areaCatalogPath = "/roommate-areas";
export const areaCatalogEndpoint = 186;
export const areaSelectionError = "Vui lòng chọn khu vực từ danh sách.";

export type Area = { code: string; provinceCode: string; label: string };
export type AreaFields = { provinceCode: string; localityCode: string; areaLabel: string };

export function readAreas(input: unknown): Area[] {
    if (!Array.isArray(input)) return [];
    return input.filter((row): row is Area =>
        isRecord(row) && typeof row.code === "string" &&
        typeof row.provinceCode === "string" && typeof row.label === "string");
}

function areaSearchText(value: string) {
    return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, " ").trim()
        .replace(/\b(?:tp hcm|tphcm|hcm|sai gon)\b/g, "ho chi minh")
        .replace(/\b(?:thanh pho|tp|tinh|quan|huyen|phuong|xa|dac khu)\s+/g, "");
}

export function searchAreas(areas: Area[], query: string) {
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

export function areaFields(area?: Area): AreaFields {
    return {
        provinceCode: area?.provinceCode ?? "",
        localityCode: area && area.code !== area.provinceCode ? area.code : "",
        areaLabel: area?.label ?? "",
    };
}

export function readAreaFields(value: unknown): AreaFields {
    const source = isRecord(value) ? value : {};
    return {
        provinceCode: typeof source.provinceCode === "string" ? source.provinceCode.trim() : "",
        localityCode: typeof source.localityCode === "string" ? source.localityCode.trim() : "",
        areaLabel: typeof source.areaLabel === "string" ? source.areaLabel.trim() : "",
    };
}

export function areaDisplayLabel(areas: Area[], value: AreaFields) {
    return value.areaLabel || areas.find(area => area.code === (value.localityCode || value.provinceCode))?.label || "";
}
