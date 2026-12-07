import assert from "node:assert/strict";
import { test } from "node:test";
import { displayFieldValue } from "../api/labels.ts";
import { localizeNotification, localizeSystemText } from "../api/presentation.ts";

test("field labels translate system values and preserve user-entered text", () => {
    assert.equal(displayFieldValue("status", "ACTIVE"), "Đang hiệu lực");
    assert.equal(displayFieldValue("fullName", "ACTIVE"), "ACTIVE");
    assert.equal(displayFieldValue("availabilityStatus", "OPEN"), "Còn phòng");
    assert.equal(displayFieldValue("rentalDecision", "AGREED"), "Đồng ý thuê");
    assert.equal(displayFieldValue("isRead", false), "Không");
    assert.equal(displayFieldValue("status", "UNKNOWN"), "UNKNOWN");
});

test("legacy notifications translate known system text and keep their resource context", () => {
    const original = { id: "7", type: "HOUSE_VERIFICATION", title: "House verification pending",
        content: "Review house #23", resourceId: "23", isRead: false };
    assert.deepEqual(localizeNotification(original), { ...original,
        title: "Hồ sơ quyền cho thuê đang chờ duyệt", content: "Kiểm tra nhà #23" });
    assert.equal(localizeNotification({ type: "HOUSE_VERIFICATION", content: "REJECT: Thiếu giấy tờ" }).content,
        "Từ chối. Thiếu giấy tờ");
    assert.equal(localizeSystemText("Lý do người dùng đã nhập"), "Lý do người dùng đã nhập");
});
