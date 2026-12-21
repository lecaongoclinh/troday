import { test } from "node:test";
import assert from "node:assert/strict";
import { roommateDraft, roommateHousingStatus, roommateProfileBody } from "../api/roommate-profile.ts";

const representative = { tenantId: "7", status: "ACTIVE" };
const roommate = { tenantId: 9, status: "ACTIVE" };
const contract = { status: "ACTIVE", representativeTenantId: "7", members: [representative, roommate] };

test("both the representative and a roommate get IN_SYSTEM before creating a profile", () => {
    const draft = roommateDraft(null, null);
    for (const user of ["7", "9"]) {
        assert.equal(roommateHousingStatus([contract], user, draft.housingStatus), "IN_SYSTEM");
    }
});

test("an active stay overrides an old external profile even after lease expiry", () => {
    const contracts = [
        { members: [{ tenantId: "9", status: "LEFT" }] },
        { ...contract, status: "EXPIRED" },
    ];
    const draft = roommateDraft({
        housingStatus: "EXTERNAL", externalContext: "Nhà cũ", preferredAreaCode: "01",
    }, []);
    const housingStatus = roommateHousingStatus(contracts, "9", draft.housingStatus);
    assert.equal(housingStatus, "IN_SYSTEM");
    const body = roommateProfileBody({ ...draft, housingStatus }, []);
    assert.equal(body.housingStatus, "IN_SYSTEM");
    assert.equal(body.externalContext, null);
});

test("another tenant's stay, a planned arrival or a departure does not lock the field", () => {
    for (const status of ["PLANNED", "LEFT", "CANCELLED"]) {
        const contracts = [{ ...contract, members: [representative, { ...roommate, status }] }];
        assert.equal(roommateHousingStatus(contracts, "9", "EXTERNAL"), "EXTERNAL");
        assert.equal(roommateHousingStatus(contracts, "9", "IN_SYSTEM"), "NO_ACCOMMODATION");
    }
    assert.equal(roommateHousingStatus([], "9", "NO_ACCOMMODATION"), "NO_ACCOMMODATION");
    assert.equal(roommateHousingStatus([contract], "11", "EXTERNAL"), "EXTERNAL");
});

test("missing contract data must not unlock a saved housing status", () => {
    assert.equal(roommateHousingStatus(undefined, "9", "EXTERNAL"), undefined);
    assert.equal(roommateHousingStatus([{ status: "ACTIVE" }], "9", "IN_SYSTEM"), undefined);
    assert.equal(roommateHousingStatus([contract], undefined, "EXTERNAL"), undefined);
});
