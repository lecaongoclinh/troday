import { test } from "node:test";
import assert from "node:assert/strict";
import {
    managementModel,
    parseSnapshot,
    periodLabel,
} from "../src/features/management-presentation.ts";
import {
    listActions,
    relatedActionIds,
} from "../src/features/resource-actions.ts";

test("invoices identify the billing period, room, due date and amount", () => {
    const invoice = managementModel("invoice", {
        id: "18",
        billingPeriod: "2026-11",
        room: { code: "A203" },
        total: "2644500",
        status: "OVERDUE",
        dueDate: "2026-11-30",
    });
    assert.equal(invoice.title, "Hóa đơn tháng 11/2026");
    assert.equal(invoice.subtitle, "Phòng A203");
    assert.match(invoice.primary!, /2\.644\.500/);
    assert.deepEqual(invoice.lines, [["Hạn thanh toán", "30/11/2026"]]);
    assert.equal(periodLabel(undefined), "Chưa xác định kỳ thu");
});
test("service cards retain free overrides and distinguish calculation methods", () => {
    const service = managementModel("room-service", {
        name: "Điện",
        unit: "kWh",
        unitPrice: "4000",
        unitPriceOverride: 0,
        calculationMethod: "METERED",
        active: true,
    });
    assert.equal(service.title, "Điện");
    assert.equal(service.icon, "zap");
    assert.match(service.primary!, /^0.*kWh$/);
    assert.doesNotMatch(service.subtitle!, /METERED/);
    assert.equal(
        managementModel("service", { name: "Internet", unitPrice: "100000" })
            .icon,
        "wifi",
    );
});
test("history and accounts show human context without changing names", () => {
    const history = managementModel("representative-history", {
        nameSnapshot: "Nguyễn Ánh",
        eventType: "APPOINTED",
        startedAt: "2026-11-01",
        endedAt: "2026-11-30",
    });
    assert.equal(history.title, "Nguyễn Ánh");
    assert.equal(history.statusText, "Đã kết thúc đại diện");
    assert.deepEqual(history.lines, [
        ["Bắt đầu", "01/11/2026"],
        ["Kết thúc", "30/11/2026"],
    ]);
    assert.equal(
        managementModel("user", { fullName: "ACTIVE", status: "ACTIVE" }).title,
        "ACTIVE",
    );
    assert.equal(
        managementModel("user", { status: "ACTIVE" }).statusText,
        "Đang hoạt động",
    );
    assert.deepEqual(parseSnapshot("invalid"), {});
    assert.equal(
        managementModel("house-verification", {
            houseSnapshot: '{"name":"Nhà Hoa"}',
        }).title,
        "Nhà Hoa",
    );
});
test("closed join requests never offer consent, withdrawal or move-in actions", () => {
    for (const status of ["EXPIRED", "CANCELLED", "REJECTED", "COMPLETED"]) {
        const request = {
            status,
            applicantId: "7",
            requestedById: "8",
            landlordId: "9",
        };
        assert.deepEqual(relatedActionIds("join", request, "7", "tenant"), []);
        assert.deepEqual(
            relatedActionIds("join", request, "9", "landlord"),
            [],
        );
    }
});
test("consent and owner actions follow the current actor, consent and hold expiry", () => {
    const request = {
        status: "PENDING_CONSENT",
        applicantId: "7",
        requestedById: "8",
        landlordId: "9",
        applicantConsented: false,
        representativeConsented: true,
    };
    assert.deepEqual(
        relatedActionIds("join", request, "7", "tenant"),
        [119, 120],
    );
    assert.deepEqual(relatedActionIds("join", request, "8", "tenant"), [120]);
    assert.deepEqual(relatedActionIds("join", request, "10", "tenant"), []);
    assert.deepEqual(
        relatedActionIds(
            "join",
            { ...request, status: "PENDING_LANDLORD" },
            "9",
            "landlord",
        ),
        [121, 122],
    );
    const now = Date.parse("2026-11-30T00:00:00Z");
    assert.deepEqual(
        relatedActionIds(
            "join",
            {
                ...request,
                status: "APPROVED",
                holdExpiresAt: "2026-12-01T00:00:00Z",
            },
            "9",
            "landlord",
            now,
        ),
        [123, 124],
    );
    assert.deepEqual(
        relatedActionIds(
            "join",
            {
                ...request,
                status: "APPROVED",
                holdExpiresAt: "2026-11-29T00:00:00Z",
            },
            "9",
            "landlord",
            now,
        ),
        [123],
    );
    assert.deepEqual(
        relatedActionIds(
            "join",
            { ...request, status: "APPROVED" },
            "10",
            "landlord",
            now,
        ),
        [],
    );
});
test("moderation and connection actions do not advertise invalid transitions", () => {
    assert.deepEqual(
        listActions("moderation", 53, {
            id: "1",
            status: "PENDING_REVIEW",
        }).map((x) => x.initial?.decision),
        ["APPROVE", "REJECT"],
    );
    assert.deepEqual(
        listActions("moderation", 53, { id: "1", status: "APPROVED" }).map(
            (x) => x.id,
        ),
        [55],
    );
    assert.deepEqual(
        listActions("moderation", 53, { id: "1", status: "HIDDEN" }).map(
            (x) => x.id,
        ),
        [56],
    );
    assert.deepEqual(
        listActions("moderation", 53, { id: "1", status: "REJECTED" }),
        [],
    );
    assert.deepEqual(
        listActions(
            "connections",
            71,
            { id: "1", status: "ACCEPTED", endedAt: "2026-11-30" },
            "7",
            "tenant",
        ),
        [],
    );
});
