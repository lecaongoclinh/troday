import {
    labels as sharedLabels,
    label as sharedLabel,
} from "../../../../shared/api/labels.ts";
export const labels: Record<string, string> = {
    ...sharedLabels,
    applicantName: "Người được mời",
    houseName: "Nhà trọ",
    nameSnapshot: "Tên tại thời điểm ghi nhận",
    roomCode: "Mã phòng",
    serviceName: "Dịch vụ",
    effectiveUnitPrice: "Đơn giá áp dụng",
    applicantConsented: "Người được mời đã đồng ý",
    representativeConsented: "Đại diện đã đồng ý",
    startedAt: "Bắt đầu",
    endedAt: "Kết thúc",
    holdExpiresAt: "Hạn giữ chỗ",
    houseSnapshot: "Thông tin nhà trọ khi nộp",
    beforeSnapshot: "Trước thay đổi",
    afterSnapshot: "Sau thay đổi",
    calculationMethodSnapshot: "Cách tính khi lập hóa đơn",
    unitPriceOverride: "Đơn giá riêng của phòng",
    pendingHouseCount: "Quyền cho thuê chờ duyệt",
    availableRoomCount: "Phòng có thể cho thuê",
};
export const label = (key: string) => labels[key] ?? sharedLabel(key);
export {
    displayValue,
    displayFieldValue,
} from "../../../../shared/api/labels.ts";
