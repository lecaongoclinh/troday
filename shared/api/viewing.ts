const beforeStart = "Chưa đến lịch hẹn xem phòng.";
const beforeEnd = "Lịch hẹn xem phòng chưa kết thúc.";

export const viewingTimeErrors: Record<string, string> = {
    "Attendance cannot precede the appointment": beforeStart,
    "No-show can only be recorded after the appointment ends": beforeEnd,
};

function isFuture(value: unknown, now: number): boolean {
    if (typeof value !== "string" || !value) return false;
    // The API uses Vietnam wall time for timestamps without an explicit offset.
    const instant = /(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? value : value + "+07:00";
    return Date.parse(instant) > now;
}

export function attendanceWarning(
    outcome: "ATTENDED" | "NO_SHOW",
    viewing: Record<string, unknown>,
    now = Date.now(),
) {
    const early = isFuture(viewing.startsAt, now);
    if (outcome === "NO_SHOW" && (early || isFuture(viewing.endsAt, now))) {
        return {
            message: early ? beforeStart : beforeEnd,
            hint: "Bạn có thể ghi nhận khách không đến sau khi kết thúc giờ hẹn.",
        };
    }
    if (early) return {
        message: beforeStart,
        hint: "Bạn có thể xác nhận khách đã đến từ giờ bắt đầu cuộc hẹn.",
    };
}
