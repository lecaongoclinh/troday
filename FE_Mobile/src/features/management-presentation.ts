import type { RecordValue } from "../api/types.ts";
import { postText } from "../../../shared/api/post-content.ts";
import { displayFieldValue } from "./forms/labels.ts";
import {
    dateLabel,
    personName,
    record,
    roomName,
    text,
} from "./presentation.ts";
import { money } from "../utils/format.ts";

export interface ManagementModel {
    title: string;
    subtitle?: string;
    caption?: string;
    icon: string;
    status?: string;
    statusText?: string;
    primary?: string;
    lines: [string, string][];
}
export function parseSnapshot(value: unknown): RecordValue {
    if (typeof value !== "string") return record(value);
    try {
        return record(JSON.parse(value));
    } catch {
        return {};
    }
}
export function periodLabel(value: unknown): string {
    return typeof value === "string" && /^\d{4}-\d{2}/.test(value)
        ? `${value.slice(5, 7)}/${value.slice(0, 4)}`
        : "Chưa xác định kỳ thu";
}
export const managementKinds = new Set([
    "invoice",
    "service",
    "house-service",
    "room-service",
    "user",
    "house-verification",
    "house-proof",
    "identity-verification",
    "landlord-verification",
    "join",
    "representative-history",
    "revision",
    "member",
    "resident",
    "post",
    "room",
    "house",
    "report",
    "audit",
    "notification",
    "connection",
    "change",
    "criterion",
    "template",
    "review",
]);
export function managementModel(
    kind: string,
    item: RecordValue,
): ManagementModel {
    const status = text(item.status);
    const base: ManagementModel = {
        title: text(item.name, item.title) ?? "Thông tin chi tiết",
        icon: "file-text",
        status,
        lines: [],
    };
    if (kind === "review")
        return {
            ...base,
            icon: "star",
            title:
                text(item.reviewerDisplayName, item.fullName) ??
                "Đánh giá của người thuê",
            primary:
                typeof item.rating === "number" ||
                typeof item.rating === "string"
                    ? `${item.rating}/5 điểm`
                    : undefined,
            caption: text(item.content),
            status: undefined,
            subtitle: item.createdAt
                ? dateLabel(item.createdAt)
                : "Trải nghiệm thuê phòng",
        };
    if (kind === "invoice")
        return {
            ...base,
            icon: "credit-card",
            title: `Hóa đơn tháng ${periodLabel(item.billingPeriod ?? item.period)}`,
            subtitle: roomName(item) ?? text(item.contractNumber),
            caption: item.invoiceNumber
                ? `Số hóa đơn: ${item.invoiceNumber}`
                : item.id
                  ? `Hóa đơn #${item.id}`
                  : undefined,
            primary: item.total != null ? money(item.total) : undefined,
            lines: item.dueDate
                ? [["Hạn thanh toán", dateLabel(item.dueDate)]]
                : [],
        };
    if (["service", "house-service", "room-service"].includes(kind)) {
        const name = text(item.name, item.serviceName) ?? "Dịch vụ phòng";
        const rate =
            item.effectiveUnitPrice ?? item.unitPriceOverride ?? item.unitPrice;
        const method =
            item.calculationMethod ??
            item.defaultCalculationMethod ??
            item.calculationMethodOverride;
        const icon = /điện/i.test(name)
            ? "zap"
            : /nước/i.test(name)
              ? "droplet"
              : /internet|wifi/i.test(name)
                ? "wifi"
                : /xe/i.test(name)
                  ? "truck"
                  : "package";
        return {
            ...base,
            title: name,
            icon,
            status: undefined,
            statusText:
                typeof item.active === "boolean"
                    ? item.active && item.houseServiceActive !== false
                        ? "Đang áp dụng"
                        : "Đã ngừng"
                    : undefined,
            primary:
                rate != null && rate !== ""
                    ? `${money(String(rate))}${item.unit ? ` / ${item.unit}` : ""}`
                    : undefined,
            subtitle: method
                ? displayFieldValue("calculationMethod", method)
                : "Cấu hình dịch vụ",
            lines:
                item.unit && rate == null
                    ? [["Đơn vị tính", String(item.unit)]]
                    : [],
        };
    }
    if (kind === "user")
        return {
            ...base,
            icon: "user",
            title: personName(item) ?? "Tài khoản người dùng",
            subtitle: (Array.isArray(item.roles)
                ? item.roles
                : item.role
                  ? [item.role]
                  : []
            )
                .map((role) => displayFieldValue("role", role))
                .join(" · "),
            caption: text(item.email, item.phoneNumber),
            statusText: status === "ACTIVE" ? "Đang hoạt động" : undefined,
        };
    if (kind.includes("verification") || kind === "house-proof") {
        const house = parseSnapshot(item.houseSnapshot);
        const houseLabel = text(item.houseName, house.name, house.house_name);
        const title =
            kind === "identity-verification"
                ? "Xác minh danh tính"
                : kind === "landlord-verification"
                  ? "Xác minh chủ trọ"
                  : "Quyền cho thuê";
        return {
            ...base,
            title:
                houseLabel ?? text(item.fullName, item.applicantName) ?? title,
            icon: "shield",
            subtitle: item.rightType
                ? displayFieldValue("rightType", item.rightType)
                : title,
            caption:
                text(
                    item.rejectionReason,
                    item.scopeDescription,
                    house.address,
                ) ?? (item.id ? `Mã hồ sơ: ${item.id}` : undefined),
            lines: item.createdAt
                ? [["Ngày nộp", dateLabel(item.createdAt)]]
                : item.reviewedAt
                  ? [["Ngày xét duyệt", dateLabel(item.reviewedAt)]]
                  : [],
        };
    }
    if (kind === "join")
        return {
            ...base,
            title:
                text(item.applicantName, item.fullName) ??
                "Yêu cầu thêm người ở",
            icon: "user-plus",
            subtitle:
                [roomName(item), text(item.houseName)]
                    .filter(Boolean)
                    .join(" · ") || text(item.contractNumber),
            caption: text(item.rejectionReason, item.message),
            lines: [
                [
                    "Người được mời",
                    item.applicantConsented ? "Đã đồng ý" : "Chưa đồng ý",
                ],
                [
                    "Đại diện phòng",
                    item.representativeConsented ? "Đã đồng ý" : "Chưa đồng ý",
                ],
                ...(item.plannedMoveInDate
                    ? [
                          [
                              "Dự kiến vào ở",
                              dateLabel(item.plannedMoveInDate),
                          ] as [string, string],
                      ]
                    : []),
                ...(item.holdExpiresAt && status === "APPROVED"
                    ? [
                          ["Giữ chỗ đến", dateLabel(item.holdExpiresAt)] as [
                              string,
                              string,
                          ],
                      ]
                    : []),
            ],
        };
    if (kind === "representative-history")
        return {
            ...base,
            icon: "repeat",
            title:
                text(item.nameSnapshot, item.fullName) ?? "Đại diện hợp đồng",
            subtitle: displayFieldValue("eventType", item.eventType),
            caption: text(item.reason),
            status: undefined,
            statusText: item.endedAt
                ? "Đã kết thúc đại diện"
                : "Đại diện hiện tại",
            lines: [
                ["Bắt đầu", dateLabel(item.startedAt)],
                [
                    "Kết thúc",
                    item.endedAt ? dateLabel(item.endedAt) : "Đang đảm nhiệm",
                ],
            ],
        };
    if (kind === "revision")
        return {
            ...base,
            title:
                item.revisionNumber != null
                    ? `Phiên bản ${item.revisionNumber}`
                    : "Phiên bản hợp đồng",
            icon: "file-text",
            subtitle: item.kind
                ? displayFieldValue("kind", item.kind)
                : "Điều khoản hợp đồng",
            primary:
                item.rentAmount != null
                    ? `${money(item.rentAmount)} / tháng`
                    : undefined,
            lines: item.startDate
                ? [
                      [
                          "Thời hạn",
                          `${dateLabel(item.startDate)} – ${dateLabel(item.endDate)}`,
                      ],
                  ]
                : [],
        };
    if (kind === "member" || kind === "resident")
        return {
            ...base,
            icon: "user",
            title: personName(item) ?? "Thành viên hợp đồng",
            subtitle: [
                item.roomCode ? "Phòng " + item.roomCode : undefined,
                item.contractNumber,
                item.representative || item.isRepresentative ? "Đại diện hợp đồng" : "Người ở trong phòng",
            ].filter(Boolean).join(" · "),
            statusText: status === "ACTIVE" ? "Đang ở" : undefined,
            lines: item.moveInDate
                ? [["Vào ở từ", dateLabel(item.moveInDate)]]
                : item.plannedMoveInDate
                  ? [["Dự kiến vào ở", dateLabel(item.plannedMoveInDate)]]
                  : [],
        };
    if (kind === "post" || kind === "room" || kind === "house") {
        const room = record(item.room);
        return {
            ...base,
            icon: kind === "house" ? "layers" : "home",
            title:
                text(
                    item.title,
                    item.name,
                    roomName(item),
                    item.code,
                    item.roomNumber,
                ) ??
                (kind === "post"
                    ? "Tin cho thuê phòng"
                    : kind === "house"
                      ? "Nhà trọ"
                      : "Phòng trọ"),
            subtitle: text(item.address, record(item.house).address),
            caption: text(item.rejectionReason, kind === "post" && typeof item.content === "string" ? postText(item.content) : item.content, item.notes),
            primary:
                item.rentAmount != null || room.rentAmount != null
                    ? `${money(item.rentAmount ?? room.rentAmount)} / tháng`
                    : undefined,
            lines: [
                ...(item.availabilityStatus
                    ? [
                          [
                              "Tình trạng phòng",
                              displayFieldValue(
                                  "availabilityStatus",
                                  item.availabilityStatus,
                              ),
                          ] as [string, string],
                      ]
                    : []),
                ...(item.area != null || room.area != null
                    ? [
                          ["Diện tích", `${item.area ?? room.area} m²`] as [
                              string,
                              string,
                          ],
                      ]
                    : []),
            ],
        };
    }
    if (kind === "report")
        return {
            ...base,
            icon: "flag",
            title:
                item.type === "DISPUTE"
                    ? "Tranh chấp hợp đồng"
                    : "Báo cáo vi phạm",
            caption: text(item.reason, item.resolution),
            lines: item.createdAt
                ? [["Ngày gửi", dateLabel(item.createdAt)]]
                : [],
        };
    if (kind === "audit")
        return {
            ...base,
            icon: "activity",
            title: item.action
                ? displayFieldValue("action", item.action)
                : "Quyết định quản trị",
            subtitle: dateLabel(item.occurredAt),
            caption: text(item.reason),
            lines: [
                ...(parseSnapshot(item.beforeSnapshot).status
                    ? [
                          [
                              "Trước thay đổi",
                              displayFieldValue(
                                  "status",
                                  parseSnapshot(item.beforeSnapshot).status,
                              ),
                          ] as [string, string],
                      ]
                    : []),
                ...(parseSnapshot(item.afterSnapshot).status
                    ? [
                          [
                              "Sau thay đổi",
                              displayFieldValue(
                                  "status",
                                  parseSnapshot(item.afterSnapshot).status,
                              ),
                          ] as [string, string],
                      ]
                    : []),
            ],
        };
    if (kind === "template")
        return {
            ...base,
            icon: "file-text",
            title: text(item.name) ?? "Mẫu hợp đồng",
            subtitle: item.version ? `Phiên bản ${item.version}` : undefined,
            caption: text(typeof item.content === "string" ? postText(item.content) : item.content),
            statusText: item.active === false ? "Ngừng sử dụng" : "Đang sử dụng",
        };
    if (kind === "notification")
        return {
            ...base,
            icon: "bell",
            title: text(item.title) ?? "Thông báo",
            caption: text(item.content),
            statusText: item.isRead ? "Đã đọc" : "Mới",
            subtitle: item.createdAt ? dateLabel(item.createdAt) : undefined,
        };
    if (kind === "connection")
        return {
            ...base,
            icon: "users",
            title: "Lời mời ở ghép",
            subtitle: item.scenario
                ? displayFieldValue("scenario", item.scenario)
                : undefined,
            caption: text(item.message),
            statusText: item.endedAt ? "Đã kết thúc kết nối" : undefined,
        };
    if (kind === "change")
        return {
            ...base,
            title: item.type
                ? displayFieldValue("type", item.type)
                : "Điều chỉnh hợp đồng",
            icon: "repeat",
            subtitle: text(item.contractNumber),
            caption: text(item.rejectionReason, item.reason),
            lines: item.requestedEffectiveDate
                ? [
                      [
                          "Ngày đề nghị áp dụng",
                          dateLabel(item.requestedEffectiveDate),
                      ],
                  ]
                : [],
        };
    if (kind === "criterion")
        return {
            ...base,
            icon: "sliders",
            subtitle: item.valueType
                ? displayFieldValue("valueType", item.valueType)
                : undefined,
            caption: text(item.category),
        };
    return {
        ...base,
        icon: "file-text",
        subtitle:
            item.version != null ? `Phiên bản ${item.version}` : undefined,
        statusText:
            typeof item.active === "boolean"
                ? item.active
                    ? "Đang sử dụng"
                    : "Đã ngừng sử dụng"
                : undefined,
        caption: text(item.content),
    };
}
