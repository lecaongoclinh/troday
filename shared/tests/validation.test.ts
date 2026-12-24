import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { URL } from 'node:url';
import { acceptsDraft, inputKind, updateDraft, validId, validPhone } from "../api/input.ts";
import { parseInvoiceService, serviceInvoiceLine } from "../api/invoice-preview.ts";
import { validate, validDate } from "../api/validation.ts";
import { paperTerms } from "../api/paper-terms.ts";
import { money, dateVN } from "../api/format.ts";
import { resourceActions, resourceTarget } from "../api/workflows.ts";
const c = JSON.parse(
    readFileSync(new URL("../api/contract.json", import.meta.url), "utf8"),
);
const check = (n: number, raw: Record<string, unknown>) => {
    const e = c.endpoints.find((entry: { id: string }) => entry.id === `API-${String(n).padStart(3, "0")}`);
    return validate(
        e.input || "",
        e.inputFields,
        raw,
        c.schemas,
        e.method === "PATCH",
    );
};
test("paper contracts keep the signed tariff including zero and an explicit empty list", () => {
    const settings = [{ id: "50", roomId: "2", houseServiceId: "3", effectiveUnitPrice: 0,
        calculationMethod: "METERED", active: true }];
    const house = [{ id: "3", name: "Điện", unit: "kWh", active: true }];
    assert.equal(paperTerms("5", settings, house), undefined);
    assert.equal(paperTerms("2", settings, []), undefined);
    const terms = paperTerms("2", settings, house);
    assert.ok(terms?.[0]?.included);
    assert.equal(terms[0].unitPrice, "0");
    const fields = { roomId: "2", paperDocumentFileId: "19", contractNumber: "HD-01", content: "Đã ký",
        rentAmount: "1000000", depositAmount: "0", startDate: "2026-11-01", endDate: "2027-10-31",
        members: [{ fullName: "An", tenantId: "12", representative: true }] };
    const input = check(113, { ...fields, serviceTerms: terms });
    assert.deepEqual(input.errors, {});
    assert.deepEqual(input.body.serviceTerms, [{ roomServiceId: "50", houseServiceId: "3", name: "Điện",
        unit: "kWh", calculationMethod: "METERED", unitPrice: "0" }]);
    assert.deepEqual(check(113, { ...fields, serviceTerms: [] }).body.serviceTerms, []);
    const invalid = check(113, { ...fields, serviceTerms: [{ ...terms[0], unitPrice: "-1" }] });
    assert.ok(invalid.errors["serviceTerms.0.unitPrice"]);
});

test("register sends only BE fields, preserves password whitespace, requires a contact", () => {
    assert.ok(check(1, { fullName: "Lan", password: "pass" }).errors.email);
    const result = check(1, {
        fullName: " Lan ",
        email: "lan@example.test",
        password: " password 123 ",
        confirmPassword: " password 123 ",
        roles: ["ADMIN"],
    });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.body, {
        fullName: "Lan",
        email: "lan@example.test",
        password: " password 123 ",
    });
});
test("money and IDs are kept exact instead of converted to floats", () => {
    const result = validate(
        "",
        [
            { name: "id", type: "id", required: true, rule: "" },
            { name: "amount", type: "money", required: true, rule: "" },
        ],
        { id: "9223372036854775807", amount: "9999999999999.99" },
        {},
    );
    assert.deepEqual(result.errors, {});
    assert.equal(result.body.amount, "9999999999999.99");
    assert.equal(result.body.id, "9223372036854775807");
    assert.equal(money("1234567.89"), "1.234.567,89 đ");
});
test("real calendar dates and Vietnam day boundaries are validated", () => {
    assert.equal(validDate("2026-02-30"), false);
    assert.equal(validDate("2028-02-29"), true);
    assert.equal(dateVN(new Date("2026-11-12T18:00:00Z")), "2026-11-13");
});
test("proposal uses the required BE clientRequestKey and timezone-qualified future datetime", () => {
    const body = {
        roomId: "1",
        conversationId: "2",
        startsAt: "2099-12-01T09:00:00+07:00",
        durationMinutes: 60,
        clientRequestKey: "c9722130-2dc4-45dc-9012-bd3ae45af501",
    };
    assert.deepEqual(check(92, body).errors, {});
    assert.ok(
        check(92, { ...body, clientRequestKey: "" }).errors.clientRequestKey,
    );
    assert.ok(
        check(92, { ...body, startsAt: "2099-12-01T09:00:00" }).errors.startsAt,
    );
});
test("phone confirmation includes BE phoneNumber field", () => {
    assert.ok(
        check(23, {
            selector: "c9722130-2dc4-45dc-9012-bd3ae45af501",
            code: "123456",
        }).errors.phoneNumber,
    );
});
test("room and house editors exclude fields BE does not save", () => {
    const result = check(44, {
        area: "20.00",
        code: "ignored",
        allowAdditionalOccupants: true,
        notes: "ignored",
    });
    assert.deepEqual(result.body, { area: "20.00" });
    assert.deepEqual(result.errors, {});
    assert.equal(
        check(4, { bio: "Hello", avatarFileId: "3" }).body.avatarFileId,
        undefined,
    );
});
test("invoice creation requires the actual payer and explicit line prices", () => {
    const result = check(147, {
        contractId: "1",
        billingPeriod: "2026-12-01",
        dueDate: "2026-12-10",
        items: [{ type: "RENT" }],
    });
    assert.ok(result.errors.payerRoomTenantId);
    assert.ok(result.errors["items.0.unitPrice"]);
    assert.ok(result.errors["items.0.quantity"]);
    const good = check(147, {
        contractId: "1",
        payerRoomTenantId: "2",
        billingPeriod: "2026-12-01",
        dueDate: "2026-12-10",
        items: [
            {
                type: "RENT",
                name: "Tiền thuê",
                unit: "tháng",
                quantity: "1",
                unitPrice: "3800000.00",
            },
        ],
    });
    assert.deepEqual(good.errors, {});
});
test("invoice editing requires items even for PATCH and guards negative meter usage", () => {
    assert.ok(check(148, { dueDate: "2026-12-10" }).errors.items);
    const result = check(147, {
        items: [
            {
                type: "SERVICE",
                name: "Điện",
                unit: "kWh",
                quantity: "1",
                unitPrice: "3500",
                roomServiceId: "1",
                previousReading: "101",
                currentReading: "100",
            },
        ],
    });
    assert.ok(result.errors["items.0.currentReading"]);
});
test("reports use exactly one concrete BE target field", () => {
    assert.ok(check(156, { reason: "Nội dung" }).errors._form);
    assert.ok(
        check(156, {
            reportedUserId: "1",
            reportedPostId: "2",
            reason: "Nội dung",
        }).errors._form,
    );
    assert.equal(
        check(156, {
            reportedPostId: "2",
            reason: "Nội dung",
            targetType: "POST",
            targetId: "2",
        }).body.targetType,
        undefined,
    );
});
test("lifestyle values support typed booleans rather than rejecting the known BE structure", () => {
    const result = check(67, {
        criteria: [
            {
                criterionId: "1",
                selfValue: "false",
                preferredValue: "true",
                importance: 5,
            },
        ],
    });
    assert.deepEqual(result.errors, {});
    assert.equal((result.body.criteria as any[])[0].selfValue, false);
});
test("private resources use BE collection reads, not nonexistent public detail access", () => {
    assert.deepEqual(resourceTarget(50, { id: "5" }), {
        endpointId: 50,
        params: {},
        kind: "listing",
        rowId: "5",
    });
    const actions = resourceActions(
        "viewing",
        { id: "1", status: "COMPLETED", rentalDecision: "AGREED" },
        { viewingId: "1" },
    );
    assert.ok(actions.some((a) => a.id === 103));
    assert.equal(
        resourceActions("notification", { id: "3", isRead: false }, {})[0].id,
        88,
    );
});

test("all numeric schema fields and endpoint overrides reject mixed text", () => {
    const groups = [
        ...Object.entries(c.schemas),
        ...c.endpoints.map((e: { input: string, inputFields: unknown[] }) => [e.input, e.inputFields]),
    ] as [string, { type: string, name: string, required: boolean, rule: string }[]][];
    const covered = new Set<string>();
    for (const [schema, fields] of groups) {
        for (const field of fields) {
            const base = field.type.split("|")[0];
            if (!["id", "id[]", "money", "integer", "decimal"].includes(base)) continue;
            const kind = inputKind(field.type, field.name, schema);
            assert.ok(kind, field.name);
            covered.add(base);
            for (const value of ["abc", "2abc", "1e3"]) {
                assert.ok(!acceptsDraft(kind, value), field.name);
                const result = validate("", [field], { [field.name]: value }, c.schemas);
                assert.ok(result.errors[field.name], field.name);
            }
        }
    }
    assert.deepEqual(covered, new Set(["id", "id[]", "money", "integer", "decimal"]));
});

test("draft edits preserve valid input and reject the entire malformed paste", () => {
    const changes: string[] = [];
    const apply = (value: string) => changes.push(value);
    for (const text of ["1,25", "1.2345", "1a2", "-1", "", "0.001"]) updateDraft("quantity", text, apply);
    updateDraft("id[]", "1, 2", apply);
    updateDraft("range", "-1.2, 3", apply);
    updateDraft(inputKind("string", "code", "Room"), "A101", apply);
    updateDraft(inputKind("string", "contractNumber"), "HD-ML-203", apply);
    assert.deepEqual(changes, ["1.25", "", "0.001", "1, 2", "-1.2, 3", "A101", "HD-ML-203"]);
});

test("room amounts and capacity respect precision, integer and positive limits", () => {
    const room = { code: "A101", status: "AVAILABLE", capacity: "3", area: "21.75", rentAmount: "3500000.50", depositAmount: "0" };
    assert.deepEqual(check(43, room).errors, {});
    for (const capacity of ["0", "-1", "2.5", "1e3", "2147483648", true, [2]]) {
        assert.ok(check(43, { ...room, capacity }).errors.capacity);
    }
    for (const area of ["0", "100000000", "3.141"]) assert.ok(check(43, { ...room, area }).errors.area);
    for (const rentAmount of ["-1", "1.000.000", "2.123", "10000000000000"])
        assert.ok(check(43, { ...room, rentAmount }).errors.rentAmount);
});

test("phone, OTP and numeric identifiers retain their own formats", () => {
    assert.ok(validPhone("+84912345678") && validPhone("0912345678"));
    for (const text of ["09123", "091234567a", "09+1234567", "0".repeat(16)]) assert.ok(!validPhone(text));
    assert.equal(check(25, { code: "001234" }).body.code, "001234");
    for (const code of ["12345", "12345a", "1234567"]) assert.ok(check(25, { code }).errors.code);
    assert.ok(validId("9223372036854775807"));
    for (const text of ["0", "1e3", "1.2", "9223372036854775808"]) assert.ok(!validId(text));
});

test("new credentials and invitations validate before sending without changing login rules", () => {
    for (const password of ["123456789", " ".repeat(10)]) {
        assert.ok(check(1, { password, email: "lan@example.test" }).errors.password);
        assert.ok(check(26, { newPassword: password }).errors.newPassword);
    }
    assert.equal(check(2, { identifier: "lan@example.test", password: "123456" }).errors.password, undefined);
    for (const applicantContact of ["lan@example.test", "+84912345678"])
        assert.equal(check(118, { applicantContact }).errors.applicantContact, undefined);
    for (const applicantContact of ["0912abc", "lan@", "lan@x@x.test"])
        assert.ok(check(118, { applicantContact }).errors.applicantContact);
});

test("meter readings require whole numbers and inherit zero as a real reading", () => {
    const service = parseInvoiceService({ roomServiceId: "7", name: "Điện", unit: "kWh", unitPrice: "3500",
        calculationMethod: "METERED", previousReading: "871.000" });
    assert.equal(service.previousReading, "871");
    assert.equal(serviceInvoiceLine(service, 2, { previousReading: "0", currentReading: "900" })?.quantity, "29");
    const first = { ...service, previousReading: null };
    assert.equal(serviceInvoiceLine(first, 1, { currentReading: "100" }), undefined);
    const zero = parseInvoiceService({ ...service, previousReading: "0.000" });
    assert.equal(serviceInvoiceLine(zero, 1, { currentReading: "0" })?.quantity, "0");
    for (const invalid of ["", "12.5", "12,5", "-12", "1e3", "1000000000"]) {
        if (invalid) assert.ok(!acceptsDraft("meter", invalid));
        assert.equal(serviceInvoiceLine(first, 1, { previousReading: invalid, currentReading: "200" }), undefined);
        assert.equal(serviceInvoiceLine(first, 1, { previousReading: "0", currentReading: invalid }), undefined);
    }
    const item = serviceInvoiceLine(service, 2, { currentReading: "900" });
    for (const field of ["previousReading", "currentReading"]) {
        const path = "items.0." + field;
        for (const value of [undefined, "1.5"]) {
            assert.ok(check(148, { items: [{ ...item, [field]: value }] }).errors[path]);
        }
    }
    assert.deepEqual(check(148, { items: [{ ...item, inheritedReading: "871.000" }] }).errors, {});
});
