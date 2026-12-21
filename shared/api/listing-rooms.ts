import { isRecord } from "./types.ts";

export type ListingChoice = { id: string; label: string; detail: string };
export type ListingHouse = ListingChoice & { rooms: ListingChoice[] };

// GET /houses includes the landlord's rooms. Room codes can repeat across houses.
export function listingHouses(data: unknown): ListingHouse[] {
    if (!Array.isArray(data)) return [];
    return data.filter(isRecord).filter(house => house.id != null).map(house => {
        const id = String(house.id);
        const rooms = Array.isArray(house.rooms) ? house.rooms.filter(isRecord) : [];
        return {
            id,
            label: String(house.name || `Nhà #${id}`),
            detail: String(house.address || ""),
            rooms: rooms.filter(room => room.id != null && (room.houseId == null || String(room.houseId) === id))
                .map(room => ({
                    id: String(room.id),
                    label: String(room.code || room.roomNumber || `Phòng #${room.id}`),
                    detail: room.title && room.title !== room.code ? String(room.title) : "",
                })),
        };
    });
}

export function listingSelection(houses: ListingHouse[], houseId: string, roomId: unknown) {
    const house = houseId ? houses.find(item => item.id === houseId)
        : roomId ? houses.find(item => item.rooms.some(room => room.id === String(roomId))) : undefined;
    return { house, room: house?.rooms.find(item => item.id === String(roomId)) };
}

export function suggestedListingTitle(house?: ListingHouse, room?: ListingChoice) {
    if (!house || !room) return "";
    const code = room.label.trim();
    const suffix = ` – ${/^phòng(?:\s|$)/iu.test(code) ? code : `Phòng ${code}`}`;
    // Keep the room code intact within the 200-character post title limit.
    const name = house.label.trim();
    const limit = 200 - suffix.length;
    return (name.length <= limit ? name : name.slice(0, limit - 1).trimEnd() + "…") + suffix;
}

function searchText(text: string) {
    return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim();
}

export function filterListingChoices(choices: ListingChoice[], query: string) {
    const term = searchText(query);
    if (!term) return choices;
    return choices.filter(item => searchText(`${item.label} ${item.detail}`).includes(term));
}
