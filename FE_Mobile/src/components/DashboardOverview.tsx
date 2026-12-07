import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { FeatureKey, RootStackParamList } from "../navigation/types";
import type { RecordValue } from "../api/types";
import { isRecord } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { useApi } from "../hooks/useApi";
import { colors, fonts, ui } from "../theme";
import { Icon, Tag } from "./common";
import type { IconName } from "./common";
import { ResourceCard } from "./DataView";

function count(value: unknown): number | undefined {
    return typeof value === "number" && Number.isInteger(value) && value >= 0
        ? value
        : undefined;
}
export function DashboardOverview({
    data,
    admin,
    onRefresh,
    refreshing,
}: {
    data: RecordValue;
    admin: boolean;
    onRefresh: () => void;
    refreshing: boolean;
}) {
    const { user } = useApp();
    const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const unpaid = useApi(admin ? null : 145, {
        query: { status: "UNPAID", page: 1, pageSize: 3 },
    });
    const overdue = useApi(admin ? null : 145, {
        query: { status: "OVERDUE", page: 1, pageSize: 3 },
    });
    const viewing = useApi(admin ? null : 95, {
        query: { status: "SCHEDULED" },
        all: true,
    });
    function open(feature: FeatureKey, tab?: number, status?: string) {
        nav.navigate("Feature", { feature, tab, status });
    }
    const waitingKeys = [
        "pendingIdentityCount",
        "pendingLandlordCount",
        "pendingHouseCount",
        "pendingPostCount",
        "pendingReportCount",
    ];
    const waiting = waitingKeys.every((key) => count(data[key]) !== undefined)
        ? waitingKeys.reduce((sum, key) => sum + Number(data[key]), 0)
        : undefined;
    const verification = [
        "pendingIdentityCount",
        "pendingLandlordCount",
        "pendingHouseCount",
    ].every((key) => count(data[key]) !== undefined)
        ? Number(data.pendingIdentityCount) +
          Number(data.pendingLandlordCount) +
          Number(data.pendingHouseCount)
        : undefined;
    const stats: {
        label: string;
        value?: number;
        icon: IconName;
        run: () => void;
    }[] = admin
        ? [
              {
                  label: "Hồ sơ chờ duyệt",
                  value: verification,
                  icon: "shield",
                  run: () => open("verifications", 37, "PENDING"),
              },
              {
                  label: "Tin chờ duyệt",
                  value: count(data.pendingPostCount),
                  icon: "layout",
                  run: () => open("moderation", undefined, "PENDING_REVIEW"),
              },
              {
                  label: "Báo cáo chờ xử lý",
                  value: count(data.pendingReportCount),
                  icon: "flag",
                  run: () => open("reports", undefined, "PENDING"),
              },
              {
                  label: "Người dùng",
                  value: count(data.userCount),
                  icon: "users",
                  run: () => open("users"),
              },
          ]
        : [
              {
                  label: "Nhà trọ",
                  value: count(data.houseCount),
                  icon: "layers",
                  run: () => open("properties"),
              },
              {
                  label: "Tổng số phòng",
                  value: count(data.roomCount),
                  icon: "key",
                  run: () => open("properties"),
              },
          ];
    const upcoming = Array.isArray(viewing.result?.data)
        ? viewing.result.data
              .filter(isRecord)
              .filter(
                  (row) =>
                      typeof row.startsAt === "string" &&
                      Date.parse(row.startsAt) >= Date.now(),
              )
              .sort((a, b) =>
                  String(a.startsAt).localeCompare(String(b.startsAt)),
              )
        : [];
    const billRows = [
        ...(Array.isArray(overdue.result?.data)
            ? overdue.result.data.filter(isRecord)
            : []),
        ...(Array.isArray(unpaid.result?.data)
            ? unpaid.result.data.filter(isRecord)
            : []),
    ];
    const billCount = unpaid.result
        ? (unpaid.result.meta.pagination?.total ??
          (Array.isArray(unpaid.result.data) ? unpaid.result.data.length : 0))
        : undefined;
    const tasks: {
        label: string;
        note: string;
        icon: IconName;
        value?: number;
        run: () => void;
    }[] = admin
        ? [
              {
                  label: "Danh tính người thuê",
                  note: "Đối chiếu giấy tờ và thông tin người nộp",
                  icon: "user-check",
                  value: count(data.pendingIdentityCount),
                  run: () => open("verifications", 12, "PENDING"),
              },
              {
                  label: "Hồ sơ chủ trọ",
                  note: "Xét duyệt đăng ký trở thành chủ trọ",
                  icon: "briefcase",
                  value: count(data.pendingLandlordCount),
                  run: () => open("verifications", 15, "PENDING"),
              },
              {
                  label: "Quyền cho thuê",
                  note: "Kiểm tra minh chứng của từng nhà trọ",
                  icon: "shield",
                  value: count(data.pendingHouseCount),
                  run: () => open("verifications", 37, "PENDING"),
              },
              {
                  label: "Kiểm duyệt tin đăng",
                  note: "Duyệt nội dung trước khi công khai",
                  icon: "layout",
                  value: count(data.pendingPostCount),
                  run: () => open("moderation", undefined, "PENDING_REVIEW"),
              },
              {
                  label: "Báo cáo và tranh chấp",
                  note: "Tiếp nhận phản ánh của người dùng",
                  icon: "flag",
                  value: count(data.pendingReportCount),
                  run: () => open("reports", undefined, "PENDING"),
              },
          ]
        : [
              {
                  label: "Theo dõi thanh toán",
                  note: "Mở các hóa đơn chưa thanh toán",
                  icon: "credit-card",
                  value: billCount,
                  run: () => open("invoices", undefined, "UNPAID"),
              },
              {
                  label: "Lịch xem phòng",
                  note: "Kiểm tra lịch hẹn và đề nghị mới",
                  icon: "calendar",
                  value: viewing.result ? upcoming.length : undefined,
                  run: () => open("viewings", 95, "SCHEDULED"),
              },
              {
                  label: "Nhập chỉ số dịch vụ",
                  note: "Lập hóa đơn cho các phòng trong nhà",
                  icon: "edit-3",
                  run: () => nav.navigate("InvoiceBatch"),
              },
          ];
    return (
        <View style={{ gap: 18 }}>
            <View style={ui.between}>
                <View style={{ flex: 1, gap: 4 }}>
                    <Text style={ui.muted}>
                        {admin ? "Không gian quản trị" : "Không gian chủ trọ"}
                    </Text>
                    <Text accessibilityRole="header" style={ui.title}>
                        Chào {user?.fullName || "bạn"}
                    </Text>
                </View>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tải lại trang chủ"
                    disabled={refreshing}
                    onPress={() => {
                        onRefresh();
                        unpaid.refresh();
                        overdue.refresh();
                        viewing.refresh();
                    }}
                    style={s.refresh}
                >
                    <Icon name="refresh-cw" size={17} />
                </Pressable>
            </View>
            <View style={s.overview}>
                <View style={ui.between}>
                    <Tag
                        text={
                            admin ? "Công việc hôm nay" : "Tình hình phòng trọ"
                        }
                    />
                    <Icon name={admin ? "check-circle" : "home"} size={22} />
                </View>
                <Text style={s.headline}>
                    {admin
                        ? waiting === undefined
                            ? "Theo dõi và xử lý yêu cầu"
                            : waiting > 0
                              ? `${waiting} việc đang chờ xử lý`
                              : "Không có yêu cầu đang chờ"
                        : count(data.availableRoomCount) !== undefined
                          ? `${data.availableRoomCount} phòng có thể cho thuê`
                          : "Quản lý nhà trọ của bạn"}
                </Text>
                <Text style={ui.muted}>
                    {admin
                        ? "Mở từng nhóm bên dưới để xem hồ sơ và nội dung cần kiểm tra."
                        : "Theo dõi nhà, lịch hẹn và các khoản thanh toán trong cùng một nơi."}
                </Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {stats.map((stat) => (
                    <Pressable
                        key={stat.label}
                        accessibilityRole="button"
                        accessibilityLabel={`Xem ${stat.label}`}
                        onPress={stat.run}
                        style={[ui.card, { width: "47%", flexGrow: 1, gap: 8 }]}
                    >
                        <View style={ui.between}>
                            <Icon name={stat.icon} size={18} />
                            <Icon
                                name="chevron-right"
                                size={14}
                                color={colors.muted}
                            />
                        </View>
                        {stat.value !== undefined ? (
                            <Text style={s.number}>{stat.value}</Text>
                        ) : (
                            <Text style={ui.muted}>Xem danh sách</Text>
                        )}
                        <Text style={ui.muted}>{stat.label}</Text>
                    </Pressable>
                ))}
            </View>
            <Text style={ui.section}>
                {admin ? "Hàng đợi cần kiểm tra" : "Việc thường làm"}
            </Text>
            <View style={[ui.card, { paddingVertical: 0, gap: 0 }]}>
                {tasks.map((task, index) => (
                    <Pressable
                        key={task.label}
                        accessibilityRole="button"
                        accessibilityLabel={task.label}
                        onPress={task.run}
                        style={[
                            s.task,
                            index > 0 && {
                                borderTopWidth: 1,
                                borderTopColor: colors.line,
                            },
                        ]}
                    >
                        <View style={s.taskIcon}>
                            <Icon name={task.icon} size={18} />
                        </View>
                        <View style={{ flex: 1, gap: 3 }}>
                            <Text style={s.taskTitle}>{task.label}</Text>
                            <Text style={[ui.muted, { fontSize: 11 }]}>
                                {task.note}
                            </Text>
                        </View>
                        {task.value !== undefined ? (
                            <Tag
                                text={String(task.value)}
                                tone={task.value > 0 ? "warning" : "muted"}
                            />
                        ) : (
                            <Icon
                                name="chevron-right"
                                size={15}
                                color={colors.muted}
                            />
                        )}
                    </Pressable>
                ))}
            </View>
            {admin ? (
                <View style={{ flexDirection: "row", gap: 10 }}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Mẫu hợp đồng"
                        onPress={() => open("templates")}
                        style={[s.shortcut, { flex: 1 }]}
                    >
                        <Icon name="file-text" size={19} />
                        <Text style={s.taskTitle}>Mẫu hợp đồng</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Nhật ký quản trị"
                        onPress={() => open("audit")}
                        style={[s.shortcut, { flex: 1 }]}
                    >
                        <Icon name="activity" size={19} />
                        <Text style={s.taskTitle}>Nhật ký</Text>
                    </Pressable>
                </View>
            ) : (
                <>
                    <View style={ui.between}>
                        <Text style={ui.section}>Hóa đơn cần chú ý</Text>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Xem tất cả hóa đơn"
                            onPress={() => open("invoices")}
                            style={{ paddingVertical: 10 }}
                        >
                            <Text style={s.link}>Xem tất cả</Text>
                        </Pressable>
                    </View>
                    {unpaid.error || overdue.error ? (
                        <Text style={ui.muted}>
                            Chưa tải được hóa đơn. Mở mục Hóa đơn để kiểm tra
                            hoặc tải lại trang.
                        </Text>
                    ) : billRows.length ? (
                        billRows.slice(0, 2).map((row, index) => (
                            <ResourceCard
                                key={String(row.id ?? index)}
                                data={row}
                                kind="invoice"
                                onPress={() =>
                                    nav.navigate("Resource", {
                                        endpointId: 146,
                                        params: {
                                            invoiceId: String(row.id),
                                        },
                                        title: "Chi tiết hóa đơn",
                                        kind: "invoice",
                                    })
                                }
                            />
                        ))
                    ) : (
                        <Text style={ui.muted}>
                            {unpaid.loading || overdue.loading
                                ? "Đang tải hóa đơn…"
                                : "Chưa có hóa đơn chưa thanh toán hoặc quá hạn."}
                        </Text>
                    )}
                    <View style={ui.between}>
                        <Text style={ui.section}>Lịch xem sắp tới</Text>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Xem tất cả lịch xem"
                            onPress={() => open("viewings")}
                            style={{ paddingVertical: 10 }}
                        >
                            <Text style={s.link}>Xem tất cả</Text>
                        </Pressable>
                    </View>
                    {viewing.error ? (
                        <Text style={ui.muted}>
                            Chưa tải được lịch hẹn. Mở mục Lịch xem phòng để
                            kiểm tra.
                        </Text>
                    ) : upcoming.length ? (
                        upcoming.slice(0, 2).map((row, index) => (
                            <ResourceCard
                                key={String(row.id ?? index)}
                                data={row}
                                kind="viewing"
                                onPress={() =>
                                    nav.navigate("Resource", {
                                        endpointId: 96,
                                        params: {
                                            viewingId: String(row.id),
                                        },
                                        title: "Chi tiết lịch xem",
                                        kind: "viewing",
                                    })
                                }
                            />
                        ))
                    ) : (
                        <Text style={ui.muted}>
                            {viewing.loading
                                ? "Đang tải lịch hẹn…"
                                : "Chưa có lịch xem sắp tới. Các cuộc hẹn đã xác nhận sẽ xuất hiện ở đây."}
                        </Text>
                    )}
                </>
            )}
        </View>
    );
}
const s = StyleSheet.create({
    overview: {
        backgroundColor: colors.soft,
        borderRadius: 18,
        padding: 18,
        gap: 12,
    },
    headline: {
        fontFamily: fonts.semibold,
        fontSize: 22,
        lineHeight: 30,
        color: colors.ink,
        letterSpacing: -0.4,
    },
    number: {
        fontFamily: fonts.bold,
        fontSize: 25,
        lineHeight: 32,
        color: colors.ink,
    },
    refresh: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.line,
        alignItems: "center",
        justifyContent: "center",
    },
    task: {
        flexDirection: "row",
        gap: 10,
        alignItems: "center",
        minHeight: 78,
        paddingVertical: 13,
    },
    taskIcon: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },
    taskTitle: {
        fontFamily: fonts.medium,
        fontSize: 13,
        lineHeight: 20,
        color: colors.ink,
    },
    shortcut: {
        backgroundColor: colors.white,
        borderRadius: 14,
        padding: 16,
        gap: 9,
        borderWidth: 1,
        borderColor: colors.line,
    },
    link: { fontFamily: fonts.medium, fontSize: 12, color: colors.teal },
});
