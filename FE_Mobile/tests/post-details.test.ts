import assert from "node:assert/strict";
import test from "node:test";
import { formatRoomArea, postDescription } from "../src/features/post-details.ts";

const summary = "Phòng cho thuê tại Phường Phú Mỹ, Quận 7, Hồ Chí Minh. Diện tích 22 m²; giá tham khảo 3,700,000 đồng/tháng.";
const amenities = "Tiện ích ghi trong tin: Máy lạnh, Bếp.";
const footer = "Thông tin lấy từ tin công khai; cần kiểm tra lại với nguồn.\r\nNguồn: https://thuephongtro.com/phong-171513.html";

test("hide the import footer and avoid repeating the room summary", () => {
    assert.equal(postDescription([summary, amenities, footer].join(" "), true, ["Bếp", "Máy lạnh"]), "");
    assert.equal(postDescription(summary, true, []), "");
    assert.equal(postDescription(summary + " " + footer, false, []), summary);
    assert.equal(postDescription(summary + " " + amenities, true, ["Bếp"]), amenities);
});

test("preserve landlord notes and unrelated links around an attribution", () => {
    const notes = "Phòng thoáng, nguồn nước sạch.\nXem sơ đồ https://example.org/map";
    assert.equal(postDescription(notes + "\n" + footer, true, []), notes);
    assert.equal(postDescription(summary + " Có lối đi riêng. " + footer, true, []), "Có lối đi riêng.");
    assert.equal(postDescription("Ban công.\nNguồn: https://example.org/p\nGiờ tự do.", false, []), "Ban công.\nGiờ tự do.");
    assert.equal(postDescription(null, false, []), "");
});

test("display area without redundant decimals", () => {
    assert.equal(formatRoomArea("22.00"), "22 m²");
    assert.equal(formatRoomArea("22.50"), "22,5 m²");
    assert.equal(formatRoomArea(20), "20 m²");
    assert.equal(formatRoomArea(null), "");
});
