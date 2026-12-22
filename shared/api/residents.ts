import { isRecord, type RecordValue } from "./types.ts";

export function residentHouses(
    houses: RecordValue[],
    contracts: RecordValue[],
    requests: RecordValue[],
    ownerId: string,
) {
    const owned = houses.filter(h => String(h.landlordId ?? h.ownerId) === ownerId);
    const scopes = owned.map(h => {
        const rooms = Array.isArray(h.rooms) ? h.rooms.filter(isRecord) : [];
        return {
            id: String(h.id),
            name: String(h.name || "Nhà trọ"),
            address: String(h.address || ""),
            occupied: rooms.some(r => Number(r.currentLoad) > 0 || r.status === "OCCUPIED"),
            rooms: new Map(rooms.map(r => [String(r.id), String(r.code || r.roomNumber || "")])),
            contracts: new Map<string, RecordValue>(),
            pending: [] as RecordValue[],
            history: [] as RecordValue[],
        };
    });
    const byHouse = new Map(scopes.map(h => [h.id, h]));
    const byContract = new Map<string, typeof scopes[number]>();
    for (const contract of contracts) {
        if (String(contract.landlordId ?? contract.ownerId) !== ownerId) continue;
        const house = byHouse.get(String(contract.houseId));
        if (!house) continue;
        house.contracts.set(String(contract.id), contract);
        byContract.set(String(contract.id), house);
        if (contract.status === "ACTIVE") house.occupied = true;
    }
    for (const request of requests) {
        if (request.status === "PENDING_CONSENT" ||
            (request.landlordId && String(request.landlordId) !== ownerId)) continue;
        const house = byContract.get(String(request.contractId));
        if (!house) continue;
        if (request.status === "PENDING_LANDLORD" || request.status === "APPROVED")
            house.pending.push(request);
        else house.history.push(request);
    }
    return scopes;
}

export type ResidentHouse = ReturnType<typeof residentHouses>[number];

export function preferredHouse(houses: ResidentHouse[], selected?: string) {
    return houses.find(h => h.id === selected)
        ?? houses.find(h => h.pending.length > 0)
        ?? houses.find(h => h.occupied)
        ?? houses[0];
}

export const residentStatuses = [
    ["ACTIVE", "Đang ở"], ["PLANNED", "Chờ vào ở"], ["LEFT", "Đã rời phòng"], ["", "Tất cả"],
] as const;

function searchText(value: string) {
    return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}

export function searchResidentHouses(houses: ResidentHouse[], query: string) {
    const terms = searchText(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return houses;
    return houses.filter(house => {
        const text = searchText(house.name + " " + house.address);
        return terms.every(term => text.includes(term));
    });
}

export function filterResidents(house: ResidentHouse, members: RecordValue[], status: string, search: string) {
    const q = searchText(search.trim());
    return members.flatMap(member => {
        const contract = house.contracts.get(String(member.contractId));
        if (!contract || (status && status !== member.status)) return [];
        const roomCode = house.rooms.get(String(member.roomId ?? contract.roomId)) || member.roomCode;
        const contractNumber = contract.contractNumber;
        if (q && !searchText([member.fullName, roomCode, contractNumber, member.identityNumber, member.phoneNumber]
            .join(" ")).includes(q)) return [];
        const representative = member.representative ?? member.isRepresentative ??
            (contract.representativeRoomTenantId != null
                ? String(member.id) === String(contract.representativeRoomTenantId)
                : !!member.tenantId && String(member.tenantId) === String(contract.representativeTenantId ?? contract.tenantId));
        return [{ ...member, roomCode, contractNumber, representative } as RecordValue];
    });
}
