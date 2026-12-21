import { isRecord } from "./types.ts";

export function paperTerms(roomId: string, settings: unknown, services: unknown) {
    if (!Array.isArray(settings) || !Array.isArray(services)) return undefined;
    const byId = new Map(services.filter(isRecord).map(s => [String(s.id), s]));
    const terms = [];
    for (const setting of settings) {
        if (!isRecord(setting) || String(setting.roomId) !== roomId) return undefined;
        const service = byId.get(String(setting.houseServiceId));
        if (!service || setting.effectiveUnitPrice == null) return undefined;
        terms.push({
            roomServiceId: String(setting.id),
            houseServiceId: String(setting.houseServiceId),
            name: String(service.name),
            unit: String(service.unit),
            calculationMethod: String(setting.calculationMethod),
            unitPrice: String(setting.effectiveUnitPrice),
            included: setting.active === true && service.active === true,
        });
    }
    return terms;
}
