import type { RecordValue } from "../api/types.ts";
import { isRecord } from "../api/types.ts";

export function text(...values: unknown[]): string | undefined {
  return values.find(
    (value): value is string => typeof value === "string" && !!value.trim(),
  );
}
export function record(value: unknown): RecordValue {
  return isRecord(value) ? value : {};
}
export function roomName(item: RecordValue): string | undefined {
  const room = record(item.room);
  const code = text(room.code, room.roomNumber, item.roomCode, item.roomNumber);
  return code ? (/^phòng\b/i.test(code) ? code : `Phòng ${code}`) : undefined;
}
export function contractLocation(item: RecordValue) {
  const house = record(item.house);
  return {
    title: [text(item.houseName, house.name), roomName(item)].filter(Boolean).join(" · "),
    address: text(item.houseAddress, house.address, item.address),
  };
}
export function currentHome(contracts: unknown, userId?: string) {
  if (!userId || !Array.isArray(contracts)) return undefined;
  const active = contracts.filter(isRecord).filter(c => c.status === "ACTIVE");
  return active.find(c => (c.representativeTenantId ?? c.viewingTenantId) === userId)
    ?? active.find(c => Array.isArray(c.members) && c.members.some(
      m => isRecord(m) && m.tenantId === userId && m.status === "ACTIVE",
    ));
}
export function personName(item: RecordValue): string | undefined {
  const profile = record(item.personalProfile);
  return text(item.fullName, item.name, profile.fullName);
}
export function conversationPeer(item: RecordValue, userId?: string): RecordValue | undefined {
  const participants = Array.isArray(item.participants)
    ? item.participants.filter(isRecord)
    : [];
  return participants.find(
    (person) => String(person.userId ?? person.id) !== userId,
  );
}
export function conversationRole(item: RecordValue, userId?: string, viewerRole?: string): string {
  if (item.type === "ROOMMATE") return "Bạn ở ghép";
  const role = conversationPeer(item, userId)?.role;
  if (role === "LANDLORD") return "Chủ trọ";
  if (role === "TENANT") return "Người thuê";
  if (role === "ADMIN") return "Quản trị viên";
  return viewerRole === "landlord" ? "Người thuê" : "Chủ trọ";
}
export function conversationName(item: RecordValue, userId?: string): string {
  const peer = conversationPeer(item, userId);
  return (
    text(
      item.peerName,
      item.participantName,
      personName(record(peer)),
      item.title,
      roomName(item),
      record(item.post).title,
    ) ?? (item.type === "ROOMMATE" ? "Kết nối ở ghép" : "Trao đổi về phòng")
  );
}
export function messagePreview(message: RecordValue): string {
  return (
    text(message.content) ??
    (message.type === "POST_SHARE"
      ? "Đã chia sẻ một tin phòng"
      : message.type === "IMAGE"
        ? "Đã gửi một ảnh"
        : "Tin nhắn hệ thống")
  );
}
export function dateLabel(value: unknown): string {
  if (typeof value !== "string") return "Chưa có ngày";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? "Chưa có ngày"
    : new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date);
}
export function timeLabel(value: unknown): string {
  const date = typeof value === "string" ? new Date(value) : new Date(NaN);
  return Number.isNaN(date.valueOf())
    ? "Chưa hẹn giờ"
    : new Intl.DateTimeFormat("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date);
}
export function dateTile(value: unknown): { day: string; month: string } {
  const label = dateLabel(value);
  const [day, month] = label.split("/");
  return month
    ? { day, month: `Tháng ${Number(month)}` }
    : { day: "—", month: "Chưa hẹn" };
}
