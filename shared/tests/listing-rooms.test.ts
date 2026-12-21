import assert from "node:assert/strict";
import { test } from "node:test";
import { filterListingChoices, listingHouses, listingSelection, suggestedListingTitle } from "../api/listing-rooms.ts";

const houses = listingHouses([
    { id: 1, name: "Nhà An", address: "Đường Láng", rooms: [{ id: 10, houseId: "1", code: "P101" }] },
    { id: "2", name: "Đông Đô", rooms: [{ id: "20", code: "P101" }, { id: "10", houseId: 1, code: "P999" }] },
    { id: 3, name: "Nhà mới", rooms: [] },
]);

test("listing searches match Vietnamese names, addresses and room codes without case or accents", () => {
    assert.deepEqual(filterListingChoices(houses, "  dong do "), [houses[1]]);
    assert.deepEqual(filterListingChoices(houses, "duong lang"), [houses[0]]);
    assert.deepEqual(filterListingChoices(houses[0].rooms, "p10"), houses[0].rooms);
    assert.deepEqual(filterListingChoices(houses[1].rooms, "999"), []);
    assert.deepEqual(filterListingChoices(houses, ""), houses);
});

test("a new listing starts empty and a room shortcut resolves its house by ID", () => {
    assert.deepEqual(listingSelection(houses, "", undefined), { house: undefined, room: undefined });
    assert.deepEqual(listingSelection(houses, "", "20"), { house: houses[1], room: houses[1].rooms[0] });
    assert.equal(listingSelection(houses, "", "missing").room, undefined);
});

test("changing house invalidates the old room even with a matching code", () => {
    assert.equal(listingSelection(houses, "2", "10").room, undefined);
    assert.equal(listingSelection(houses, "2", "20").room?.id, "20");
    assert.equal(listingSelection(houses, "3", "20").room, undefined);
    assert.equal(listingSelection(houses, "deleted", "20").room, undefined);
});

test("suggested titles include the chosen house and room without repeating Phòng", () => {
    assert.equal(suggestedListingTitle(houses[0]), "");
    assert.equal(suggestedListingTitle(houses[0], houses[0].rooms[0]), "Nhà An – Phòng P101");
    assert.equal(suggestedListingTitle(houses[1], houses[1].rooms[0]), "Đông Đô – Phòng P101");
    const room = { ...houses[0].rooms[0], label: "Phòng 204" };
    assert.equal(suggestedListingTitle(houses[0], room), "Nhà An – Phòng 204");
    const long = suggestedListingTitle({ ...houses[0], label: "A".repeat(200) }, room);
    assert.equal(long.length, 200);
    assert.ok(long.endsWith("… – Phòng 204"));
});
