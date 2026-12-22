import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { URL } from "node:url";
import {
    labels,
    label,
    values,
    displayValue,
    displayFieldValue,
} from "../api/labels.ts";
import {
    localizeNotification,
    userFacingError,
    endpointTitle,
    snapshotText,
} from "../api/presentation.ts";
import { dateTime } from "../api/format.ts";
import { enumOptions, nestedFields } from "../api/validation.ts";

const contract = JSON.parse(
    readFileSync(new URL("../api/contract.json", import.meta.url), "utf8"),
);

test("viewing details use Vietnamese labels and translate every rental decision", () => {
    assert.equal(label("startsAt"), "Bắt đầu");
    assert.equal(label("endsAt"), "Kết thúc");
    assert.equal(
        label("attendanceConfirmedAt"),
        "Thời gian xác nhận đã xem phòng",
    );
    for (const [code, text] of Object.entries({
        WAITING: "Chưa quyết định",
        AGREED: "Đồng ý thuê",
        DECLINED: "Không thuê",
        WITHDRAWN: "Đã rút",
    }))
        assert.equal(displayFieldValue("rentalDecision", code), text);
    assert.equal(displayFieldValue("status", "COMPLETED"), "Hoàn thành");
    const when = dateTime("2026-08-12T11:22:00Z");
    assert.match(when, /18:22/);
    assert.match(when, /12\/08\/2026/);
    assert.doesNotMatch(when, /Th8|Aug/);
});

test("all API form and filter fields have sentence case Vietnamese labels and enum choices", () => {
    const schemas = { ...contract.schemas, ...nestedFields };
    const fields = [
        ...Object.values(schemas).flat(),
        ...contract.endpoints.flatMap((e: any) => [
            ...e.inputFields,
            ...e.query,
        ]),
    ];
    for (const field of fields as { name: string }[]) {
        if (!field.name) continue;
        assert.ok(
            Object.hasOwn(labels, field.name),
            `Missing label: ${field.name}`,
        );
        assert.match(label(field.name), /^\p{Lu}/u, field.name);
    }
    for (const [schema, fields] of Object.entries(schemas)) {
        for (const field of fields as any[]) {
            if (!field.type.startsWith("enum")) continue;
            for (const value of enumOptions(schema, field)) {
                assert.ok(
                    Object.hasOwn(values, value),
                    `Missing choice: ${schema}.${field.name}=${value}`,
                );
                assert.match(displayValue(value), /^\p{Lu}/u, value);
            }
        }
    }
});

test("all persisted API states have translations, including statuses absent from forms", () => {
    const sql = readFileSync(
        new URL("../../BE/schema.sql", import.meta.url),
        "utf8",
    );
    const codes = new Set(
        [...sql.matchAll(/CHECK\s*\([^\n]+/gi)].flatMap((match) =>
            [...match[0].matchAll(/'([A-Z][A-Z_]+)'/g)].map((m) => m[1]),
        ),
    );
    for (const code of codes)
        assert.ok(
            Object.hasOwn(values, code),
            `Missing persisted state: ${code}`,
        );
});

test("detail field labels cover backend DTO fields without exposing API names", () => {
    const services = new URL(
        "../../BE/src/main/java/com/troday/api/service/",
        import.meta.url,
    );
    for (const file of readdirSync(services).filter((file) =>
        file.endsWith(".java"),
    )) {
        const source = readFileSync(new URL(file, services), "utf8");
        for (const match of source.matchAll(/\.put\("([a-z][A-Za-z0-9]*)"/g)) {
            const key = match[1];
            if (
                /(password|token|secret|storageKey|sha256|uploadUrl|downloadUrl|resetGrant)/i.test(
                    key,
                )
            )
                continue;
            assert.ok(
                Object.hasOwn(labels, key),
                `Missing DTO label: ${file}:${key}`,
            );
        }
    }
    assert.equal(label("futureBackendField"), "Thông tin bổ sung");
    assert.equal(displayFieldValue("status", "FUTURE_STATE"), "Chưa xác định");
});

test("system translations preserve user names, titles, free text and natural language gender", () => {
    for (const field of [
        "title",
        "name",
        "fullName",
        "content",
        "reason",
        "message",
        "code",
    ])
        assert.equal(displayFieldValue(field, "ACTIVE"), "ACTIVE", field);
    assert.equal(displayFieldValue("gender", "Nữ"), "Nữ");
    assert.equal(displayFieldValue("preferredGender", "female"), "Nữ");
    assert.equal(displayFieldValue("roles", "TENANT"), "Người thuê");
    assert.equal(displayFieldValue("muted", false), "Không");
    assert.equal(
        displayFieldValue("method", "embedding-cosine"),
        "So khớp nội dung phòng",
    );
});

test("legacy English system notifications are localized without changing user content", () => {
    const source = {
        type: "REPRESENTATIVE_CHANGED",
        title: "Contract representative changed",
        content: "Nguyễn An is now the representative. Theo thỏa thuận",
        isRead: false,
    };
    const translated = localizeNotification(source);
    assert.equal(translated.title, "Thay đổi đại diện hợp đồng");
    assert.equal(
        translated.content,
        "Nguyễn An hiện là người đại diện. Theo thỏa thuận",
    );
    assert.equal(
        source.content,
        "Nguyễn An is now the representative. Theo thỏa thuận",
    );
    assert.equal(
        localizeNotification({
            type: "HOUSE_VERIFICATION",
            title: "House verification pending",
            content: "Review house #12",
        }).content,
        "Xét duyệt nhà trọ #12",
    );
    assert.equal(
        localizeNotification({
            type: "HOUSE_VERIFICATION",
            content: "REJECT: Cần bổ sung giấy tờ",
        }).content,
        "Từ chối: Cần bổ sung giấy tờ",
    );
    assert.equal(
        localizeNotification({ type: "NEW_MESSAGE", content: "Hello An" })
            .content,
        "Hello An",
    );
});

test("English server errors and technical validation fields have readable Vietnamese presentation", () => {
    assert.equal(
        userFacingError("No-show can only be recorded after the appointment ends", "Dữ liệu đã thay đổi."),
        "Lịch hẹn xem phòng chưa kết thúc.",
    );
    assert.equal(
        userFacingError("Attendance cannot precede the appointment", "Dữ liệu đã thay đổi."),
        "Chưa đến lịch hẹn xem phòng.",
    );
    assert.equal(
        userFacingError(
            "Room already has an open contract",
            "Phòng không còn đủ điều kiện.",
        ),
        "Phòng không còn đủ điều kiện.",
    );
    assert.equal(
        userFacingError("startsAt không hợp lệ", "Có lỗi."),
        "Bắt đầu không hợp lệ",
    );
    assert.equal(
        userFacingError("Trạng thái AGREED không hợp lệ", "Có lỗi."),
        "Trạng thái đồng ý thuê không hợp lệ",
    );
    assert.equal(
        endpointTitle("API-012", "Danh sách hồ sơ identity"),
        "Hồ sơ xác minh danh tính",
    );
});

test("audit snapshots display Vietnamese fields and states instead of raw JSON", () => {
    assert.equal(snapshotText('{"status":"LOCKED"}'), "Trạng thái: Đã khóa");
    assert.equal(
        snapshotText({ status: "APPROVED", fullName: "ACTIVE" }),
        "Trạng thái: Đã duyệt; Họ và tên: ACTIVE",
    );
    assert.equal(snapshotText("LOCKED", "status"), "Đã khóa");
});
