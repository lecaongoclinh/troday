import assert from "node:assert/strict";
import test from "node:test";
import { fillMessageGap } from "../api/chat-history.ts";

function page(first: number, last: number, cursor: string | null) {
    return {
        items: Array.from({ length: last - first + 1 }, (_, index) => ({ id: String(first + index) })),
        cursor,
    };
}

test("chat fills multiple missing pages after being offline", async () => {
    const cursors: string[] = [];
    const messages = await fillMessageGap(page(46, 65, "46"), "12", async cursor => {
        cursors.push(cursor);
        return cursor === "46" ? page(26, 45, "26") : page(6, 25, "6");
    });
    assert.deepEqual(cursors, ["46", "26"]);
    assert.deepEqual(messages.map(message => Number(message.id)).sort((a, b) => a - b),
        Array.from({ length: 60 }, (_, index) => index + 6));
});

test("chat keeps initial and overlapping pages lightweight", async () => {
    const latest = page(21, 40, "21");
    const unexpected = async () => { throw new Error("Unexpected request"); };
    assert.deepEqual(await fillMessageGap(latest, undefined, unexpected), latest.items);
    assert.deepEqual(await fillMessageGap(latest, "25", unexpected), latest.items);
});
