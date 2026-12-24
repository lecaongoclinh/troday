import { test } from "node:test";
import assert from "node:assert/strict";
import {
  contractLocation,
  currentHome,
  conversationName,
  conversationRole,
  dateLabel,
  dateTile,
  messagePreview,
  roomName,
  timeLabel,
} from "../src/features/presentation.ts";

test("mobile cards use meaningful room context instead of bare database identifiers", () => {
  assert.equal(
    roomName({ id: "701", roomId: "201", room: { code: "A203" } }),
    "Phòng A203",
  );
  assert.equal(roomName({ room: { roomNumber: "Phòng B102" } }), "Phòng B102");
  assert.equal(roomName({ roomId: "201" }), undefined);
  assert.equal(
    conversationName(
      { id: "37", type: "ROOM_INQUIRY", room: { code: "A203" } },
      "7",
    ),
    "Phòng A203",
  );
  assert.equal(
    conversationName({ id: "37", type: "ROOM_INQUIRY" }, "7"),
    "Trao đổi về phòng",
  );
});
test("conversation titles select the other participant and preserve their name", () => {
  const conversation = {
    participants: [
      { userId: "7", fullName: "Tôi" },
      { userId: "8", fullName: "Nguyễn Ánh" },
    ],
  };
  assert.equal(conversationName(conversation, "7"), "Nguyễn Ánh");
  assert.equal(messagePreview({ type: "TEXT", content: "ACTIVE" }), "ACTIVE");
  assert.equal(
    messagePreview({ type: "POST_SHARE" }),
    "Đã chia sẻ một tin phòng",
  );
});
test("conversation tags use the peer's role and the roommate relationship", () => {
  const conversation = { type: "ROOM_INQUIRY", participants: [
    { userId: "7", fullName: "Tôi", role: "TENANT" },
    { userId: "8", fullName: "Nguyễn Ánh", role: "LANDLORD" },
  ] };
  assert.equal(conversationName(conversation, "7"), "Nguyễn Ánh");
  assert.equal(conversationRole(conversation, "7", "tenant"), "Chủ trọ");
  assert.equal(conversationName(conversation, "8"), "Tôi");
  assert.equal(conversationRole(conversation, "8", "landlord"), "Người thuê");
  assert.equal(conversationRole({ ...conversation, type: "ROOMMATE" }, "7", "tenant"), "Bạn ở ghép");
});
test("mobile dates respect Vietnam time and calendar dates keep their original day", () => {
  assert.equal(dateLabel("2026-12-01"), "01/12/2026");
  assert.equal(dateLabel("2026-11-30T18:30:00Z"), "01/12/2026");
  assert.equal(timeLabel("2026-11-30T18:30:00Z"), "01:30");
  assert.deepEqual(dateTile("2026-12-05T18:30:00+07:00"), {
    day: "05",
    month: "Tháng 12",
  });
  assert.deepEqual(dateTile(null), { day: "—", month: "Chưa hẹn" });
});

test("current home uses the active tenancy and the private contract location", () => {
  const lease = {
    status: "ACTIVE", representativeTenantId: "7", houseName: "Nhà trọ An Nhiên",
    roomCode: "P101", houseAddress: "18/6 Thành Thái, TP. Hồ Chí Minh",
    members: [{ tenantId: "8", status: "ACTIVE" }, { tenantId: "9", status: "LEFT" }],
  };
  const rows = [{ ...lease, status: "TERMINATED" }, lease];
  assert.equal(currentHome(rows, "7"), lease);
  assert.equal(currentHome(rows, "8"), lease);
  assert.equal(currentHome(rows, "9"), undefined);
  assert.equal(currentHome(rows, "10"), undefined);
  assert.deepEqual(contractLocation(lease), {
    title: "Nhà trọ An Nhiên · Phòng P101", address: lease.houseAddress,
  });
  assert.equal(contractLocation({ roomId: "79", houseId: "2" }).title, "");
});
