import { test } from "node:test";
import assert from "node:assert/strict";
import { filterResidents, preferredHouse, residentHouses, searchResidentHouses } from "../api/residents.ts";

const houses = [
    { id: 1, name: "Nhà An", landlordId: 7, rooms: [{ id: 10, roomNumber: "A101" }] },
    { id: 2, name: "Nhà An", landlordId: 7, rooms: [{ id: 20, roomNumber: "A101" }] },
    { id: 3, name: "Nhà khác", landlordId: 8 },
];
const contracts = [
    { id: 11, houseId: 1, landlordId: 7, status: "ACTIVE", contractNumber: "HD-01", roomId: 10 },
    { id: 22, houseId: 2, landlordId: 7, contractNumber: "HD-02", roomId: 20 },
    { id: 33, houseId: 3, landlordId: 8 },
];

test("House search combines Vietnamese names and addresses without changing the current scope", () => {
    const scopes = residentHouses([
        { ...houses[0], address: "10 Đường Hoa, Hà Nội" },
        { ...houses[1], address: "18 Thành Thái" },
        houses[2],
    ], contracts, [], "7");
    assert.equal(searchResidentHouses(scopes, "  ").length, 2);
    assert.equal(searchResidentHouses(scopes, "NHÀ AN").length, 2);
    assert.deepEqual(searchResidentHouses(scopes, " duong  hoa nha an ").map(h => h.id), ["1"]);
    assert.deepEqual(searchResidentHouses(scopes, "thành thai").map(h => h.id), ["2"]);
    assert.equal(searchResidentHouses(scopes, "nha khac").length, 0);
    assert.equal(preferredHouse(scopes, "1")?.id, "1");
});

test("Residents and requests follow the contract's house even when names and room codes match", () => {
    const scopes = residentHouses(houses, contracts, [
        { contractId: 22, status: "PENDING_LANDLORD" },
        { contractId: "22", status: "APPROVED" },
        { contractId: 22, status: "COMPLETED" },
        { contractId: 11, status: "PENDING_CONSENT" },
        { contractId: 11, landlordId: 8, status: "APPROVED" },
        { contractId: 33, status: "APPROVED" },
        { contractId: 99, status: "APPROVED" },
    ], "7");
    assert.deepEqual(scopes.map(h => [h.id, h.pending.length, h.history.length]), [["1", 0, 0], ["2", 2, 1]]);
    assert.equal(preferredHouse(scopes)?.id, "2");
    assert.equal(preferredHouse(scopes, "1")?.id, "1");
    assert.equal(preferredHouse(scopes, "3")?.id, "2");
    const members = [
        { contractId: "11", status: "ACTIVE", fullName: "Đỗ Ánh" },
        { contractId: "11", status: "LEFT", fullName: "Bảo" },
        { contractId: "22", status: "ACTIVE", fullName: "Đỗ Ánh" },
    ];
    for (const term of ["do anh", "a101", "hd-01"]) {
        assert.deepEqual(filterResidents(scopes[0], members, "ACTIVE", term).map(m => m.contractId), ["11"]);
    }
    assert.equal(filterResidents(scopes[0], members, "", "").length, 2);
    assert.equal(filterResidents(scopes[1], members, "", "HD-01").length, 0);
});

test("House selection falls back to an occupied house, then the first house or an empty state", () => {
    const reversed = houses.slice().reverse();
    assert.equal(preferredHouse(residentHouses(reversed, contracts, [], "7"))?.id, "1");
    assert.equal(preferredHouse(residentHouses(reversed, [], [], "7"))?.id, "2");
    assert.equal(preferredHouse([], "1"), undefined);
});
