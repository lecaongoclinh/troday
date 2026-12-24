import { test } from "node:test";
import assert from "node:assert/strict";
import { roommateCardData, criterionOptions, sleepTimeInput, roommateDraft, roommateHousingStatus, roommateProfileBody } from "../api/roommate-profile.ts";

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

test("bedtime is optional, round-trips HH:mm and can be mandatory at weight zero", () => {
    const options = criterionOptions([{ id: 7, code: "SLEEP_TIME", name: "Giờ ngủ", valueType: "TIME" }]);
    const profile = roommateDraft({ preferredAreaCode: "01" }, []);
    assert.deepEqual(roommateProfileBody(profile, options).criteria, []);
    const sleep = { self: sleepTimeInput("2330"), preferred: sleepTimeInput("00:30"), importance: "0", mandatory: true };
    profile.habits["7"] = sleep;
    assert.deepEqual(roommateProfileBody(profile, options).criteria, [
        { criterionId: "7", selfValue: "23:30", preferredValue: "00:30", importance: 0, isMandatory: true },
    ]);
    sleep.preferred = "24:00";
    assert.throws(() => roommateProfileBody(profile, options), /23:59/);
    sleep.preferred = "";
    assert.throws(() => roommateProfileBody(profile, options), /bắt buộc/);
});

test("roommate card uses public information and preserves false values and partial budgets", () => {
    const card = roommateCardData({
        displayName: "Phạm Gia Hân", gender: "FEMALE", preferredGender: "ANY", budgetMax: "3000000.00",
        availableFrom: "2026-12-05", score: 0.92, similarity: 0.86,
        lifestyles: [
            { code: "PETS", label: "Nuôi thú cưng", value: false },
            { code: "CLEANLINESS", value: 4 },
            { code: "SMOKING", value: null },
        ],
    });
    assert.equal(card.initials, "GH");
    assert.equal(card.personalGender, "Nữ");
    assert.equal(roommateCardData({ preferredGender: "MALE" }).personalGender, "Chưa chia sẻ");
    assert.equal(card.gender, "Không giới hạn");
    assert.equal(card.genderRequired, false);
    assert.equal(roommateCardData({}).genderRequired, false);
    assert.equal(roommateCardData({ preferredGender: "FEMALE" }).genderRequired, true);
    assert.equal(card.budget, "Tối đa 3.000.000 đ");
    assert.equal(card.available, "05/12/2026");
    assert.deepEqual(card.habits.map(h => h.value), ["Không", "Khá gọn gàng"]);
    assert.equal("score" in card || "similarity" in card, false);
    assert.deepEqual(roommateCardData({}).habits, []);
});

test("card requirements use the requested values independently of the person's habits", () => {
    const card = roommateCardData({
        lifestyles: [{ code: "PETS", label: "Nuôi thú cưng", value: true }],
        mandatoryCriteria: [
            { code: "PETS", label: "Nuôi thú cưng", value: false },
            { code: "SLEEP_TIME", label: "Giờ ngủ", value: "23:30" },
            { code: "CLEANLINESS", value: 5 },
            { code: "PRIVACY", value: null },
        ],
    });
    assert.equal(card.habits[0].value, "Có");
    assert.deepEqual(card.mandatoryCriteria.map(item => item.value), ["Không", "23:30", "Rất gọn gàng"]);
    assert.deepEqual(roommateCardData({}).mandatoryCriteria, []);
});
