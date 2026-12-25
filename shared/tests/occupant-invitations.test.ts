import { test } from "node:test";
import assert from "node:assert/strict";
import { candidateResult, lookupCandidates } from "../api/occupant-invitations.ts";

test("only an absent email explicitly authorized by the server can be invited", () => {
    const address = "linh@example.test";
    const absent = { items: [], canInviteByEmail: true };
    assert.equal(candidateResult(address, absent).canInviteByEmail, true);
    assert.equal(candidateResult("0901234567", absent).canInviteByEmail, false);
    assert.equal(candidateResult("linh@", absent).canInviteByEmail, false);
    assert.equal(candidateResult(address, { ...absent, pending: true }).canInviteByEmail, false);
    assert.equal(candidateResult(address, { ...absent, canInviteByEmail: false }).canInviteByEmail, false);
    assert.throws(() => candidateResult(address, { items: [] }));
    const existing = candidateResult(address, { ...absent, items: [{ id: 41, fullName: "Linh" }] });
    assert.equal(existing.canInviteByEmail, false);
    assert.equal(existing.items[0].id, "41");
});

test("a late response cannot replace the current recipient", async () => {
    let complete!: (value: unknown) => void;
    const response = new Promise(resolve => { complete = resolve; });
    let start!: () => void;
    const started = new Promise<void>(resolve => { start = resolve; });
    const results: unknown[] = [];
    const abort = lookupCandidates("", () => { start(); return response; },
        value => results.push(value), error => results.push(error));
    await started;
    abort?.();
    complete({ items: [], canInviteByEmail: false });
    await response;
    assert.deepEqual(results, []);
});

test("short names search connections, and a missing name never offers registration", async () => {
    const empty = candidateResult("Minh Hà", { items: [], canInviteByEmail: true });
    assert.equal(empty.canInviteByEmail, false);
    assert.match(empty.hint, /Không tìm thấy kết nối/);
    const result = await new Promise<ReturnType<typeof candidateResult>>((resolve, reject) => {
        lookupCandidates("ha", async () => ({
            items: [{ id: 42, fullName: "Đặng Thu Hà" }], canInviteByEmail: false,
        }), resolve, reject);
    });
    assert.equal(result.items[0].id, "42");
    assert.equal(result.hint, "Bạn đã kết nối");
    assert.equal(result.canInviteByEmail, false);
});
